import { PrinterOutlined } from '@ant-design/icons';
import { Button, Card, Descriptions, Divider, Spin, Table, Tag, Typography } from 'antd';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { useGetSingleStockTransferQuery } from '../api/stockTransferEndpoints';
import type { IStockTransferItem, StockTransferStatus } from '../types/stockTransferTypes';

const { Text } = Typography;

type Props = {
  id: number | string;
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const ViewStockTransferModal = ({ id }: Props) => {
  const { data, isLoading } = useGetSingleStockTransferQuery(id);
  const transfer = data?.data;

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!transfer) {
    return <div>Stock transfer record not found</div>;
  }

  const getStatusTag = (status: StockTransferStatus) => {
    switch (status) {
      case 'DRAFT':
        return <Tag color='default'>DRAFT</Tag>;
      case 'PENDING':
        return <Tag color='warning'>REQUESTED / PENDING</Tag>;
      case 'SENT':
      case 'IN_TRANSIT':
        return <Tag color='processing'>IN TRANSIT</Tag>;
      case 'RECEIVED':
        return <Tag color='success'>RECEIVED IN FULL</Tag>;
      case 'PARTIALLY_RECEIVED':
        return <Tag color='orange'>PARTIALLY RECEIVED</Tag>;
      case 'CANCELLED':
        return <Tag color='error'>CANCELLED</Tag>;
      default:
        return <Tag color='default'>{status}</Tag>;
    }
  };

  const items = transfer.items || [];

  const handlePrintChallan = () => {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) return;

    const itemRows = items
      .map((item, idx) => {
        const sent = Number(item.quantity_sent);
        const rec = Number(item.quantity_received || 0);
        const diff = rec - sent;
        const varianceText =
          transfer.status === 'RECEIVED' || transfer.status === 'PARTIALLY_RECEIVED'
            ? diff === 0
              ? 'Exact'
              : String(diff)
            : 'Pending';
        const productTitle = escapeHtml(item.product_title || '');
        const variantPart = item.variant_name ? ` (${escapeHtml(item.variant_name)})` : '';
        const skuPart = escapeHtml(item.product_sku || '');
        const batchPart = item.batch_number ? escapeHtml(item.batch_number) : '-';
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td><strong>${productTitle}</strong>${variantPart}<br/><span style="color:#666;font-size:11px;">SKU: ${skuPart}</span></td>
            <td style="text-align:center;">${batchPart}</td>
            <td style="text-align:center;">${sent}</td>
            <td style="text-align:center;">${rec}</td>
            <td style="text-align:center;">${varianceText}</td>
          </tr>
        `;
      })
      .join('');

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Transfer Challan - ${escapeHtml(transfer.transfer_number)}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #222; font-size: 13px; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #222; padding-bottom: 12px; margin-bottom: 16px; }
            .title { font-size: 20px; font-weight: 700; margin: 0; }
            .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
            .box { border: 1px solid #d9d9d9; border-radius: 4px; padding: 10px 12px; }
            .box h4 { margin: 0 0 6px; font-size: 13px; color: #555; text-transform: uppercase; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #d9d9d9; padding: 8px; text-align: left; }
            th { background: #f5f5f5; font-weight: 600; }
            .notes { margin-top: 14px; padding: 10px 12px; background: #fafafa; border: 1px solid #e8e8e8; border-radius: 4px; }
            .signatures { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 24px; margin-top: 48px; text-align: center; }
            .sig-line { border-top: 1px solid #333; padding-top: 6px; font-weight: 600; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1 class="title">STOCK TRANSFER CHALLAN</h1>
              <div>Voucher: <strong>${escapeHtml(transfer.transfer_number)}</strong></div>
            </div>
            <div style="text-align:right;">
              <div>Status: <strong>${escapeHtml(transfer.status)}</strong></div>
              <div>Created: ${escapeHtml(dateAndTimeFormat(transfer.created_at))}</div>
            </div>
          </div>

          <div class="meta-grid">
            <div class="box">
              <h4>Source (From)</h4>
              <div><strong>Branch:</strong> ${escapeHtml(transfer.from_branch_name || 'Central')}</div>
              <div><strong>Warehouse:</strong> ${escapeHtml(transfer.from_warehouse_name || '')} (${escapeHtml(transfer.from_warehouse_code || '')})</div>
              <div><strong>Sent At:</strong> ${transfer.sent_at ? escapeHtml(dateAndTimeFormat(transfer.sent_at)) : '-'}</div>
            </div>
            <div class="box">
              <h4>Destination (To)</h4>
              <div><strong>Branch:</strong> ${escapeHtml(transfer.to_branch_name || 'Central')}</div>
              <div><strong>Warehouse:</strong> ${escapeHtml(transfer.to_warehouse_name || '')} (${escapeHtml(transfer.to_warehouse_code || '')})</div>
              <div><strong>Received At:</strong> ${transfer.received_at ? escapeHtml(dateAndTimeFormat(transfer.received_at)) : '-'}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width:40px;text-align:center;">#</th>
                <th>Product</th>
                <th style="width:120px;text-align:center;">Batch</th>
                <th style="width:100px;text-align:center;">Dispatched</th>
                <th style="width:100px;text-align:center;">Received</th>
                <th style="width:90px;text-align:center;">Variance</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows}
            </tbody>
          </table>

          ${
            transfer.notes
              ? `<div class="notes"><strong>Notes:</strong> ${escapeHtml(transfer.notes)}</div>`
              : ''
          }

          <div class="signatures">
            <div class="sig-line">Prepared By (${escapeHtml(transfer.created_by_name || 'System')})</div>
            <div class="sig-line">Dispatched By</div>
            <div class="sig-line">Received By (${escapeHtml(transfer.received_by_name || 'Pending')})</div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <Card
      size='small'
      className='modal-container'
      extra={
        <Button icon={<PrinterOutlined />} type='primary' ghost onClick={handlePrintChallan}>
          Print Transfer Challan
        </Button>
      }
    >
      <Descriptions bordered size='small' column={{ xs: 1, sm: 2, md: 3 }} style={{ marginBottom: 16 }}>
        <Descriptions.Item label='Transfer Number'>
          <Text strong style={{ color: '#1677ff' }}>{transfer.transfer_number}</Text>
        </Descriptions.Item>
        <Descriptions.Item label='Transfer Status'>
          {getStatusTag(transfer.status)}
        </Descriptions.Item>
        <Descriptions.Item label='Total Items'>
          <strong>{transfer.items_count ?? items.length}</strong> product lines
        </Descriptions.Item>
        <Descriptions.Item label='Source Branch'>
          {transfer.from_branch_name || 'Central'}
        </Descriptions.Item>
        <Descriptions.Item label='Source Warehouse'>
          <strong>{transfer.from_warehouse_name}</strong> ({transfer.from_warehouse_code})
        </Descriptions.Item>
        <Descriptions.Item label='Sent At'>
          {transfer.sent_at ? dateAndTimeFormat(transfer.sent_at) : '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Destination Branch'>
          {transfer.to_branch_name || 'Central'}
        </Descriptions.Item>
        <Descriptions.Item label='Destination Warehouse'>
          <strong>{transfer.to_warehouse_name}</strong> ({transfer.to_warehouse_code})
        </Descriptions.Item>
        <Descriptions.Item label='Received At'>
          {transfer.received_at ? dateAndTimeFormat(transfer.received_at) : '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Created By'>
          {transfer.created_by_name || 'System'}
        </Descriptions.Item>
        <Descriptions.Item label='Received By'>
          {transfer.received_by_name || '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Created Date'>
          {dateAndTimeFormat(transfer.created_at)}
        </Descriptions.Item>
      </Descriptions>

      {transfer.notes && (
        <div style={{ marginBottom: 16, background: '#fafafa', padding: '8px 12px', borderRadius: 6, border: '1px solid #f0f0f0' }}>
          <Text type='secondary'><strong>Notes: </strong>{transfer.notes}</Text>
        </div>
      )}

      <Divider style={{ margin: '12px 0' }}>Dispatched Line Items</Divider>

      <Table<IStockTransferItem>
        dataSource={items}
        rowKey='id'
        pagination={false}
        size='small'
        bordered
        columns={[
          {
            title: 'Product Title',
            dataIndex: 'product_title',
            key: 'product_title',
            render: (title: string, item) => (
              <div>
                <strong>{title}</strong>
                {item.variant_name && <Tag color='geekblue' style={{ marginLeft: 6 }}>{item.variant_name}</Tag>}
                <div style={{ fontSize: 11, color: '#999' }}>SKU: {item.product_sku}</div>
              </div>
            ),
          },
          {
            title: 'Batch',
            dataIndex: 'batch_number',
            key: 'batch_number',
            width: 130,
            align: 'center',
            render: (batch?: string) => (batch ? <Tag color='purple'>{batch}</Tag> : '-'),
          },
          {
            title: 'Dispatched Qty',
            dataIndex: 'quantity_sent',
            key: 'quantity_sent',
            width: 130,
            align: 'center',
            render: (qty: number) => <Text strong style={{ color: '#1677ff', fontSize: 13 }}>{qty}</Text>,
          },
          {
            title: 'Received Qty',
            dataIndex: 'quantity_received',
            key: 'quantity_received',
            width: 130,
            align: 'center',
            render: (qty: number, item) => {
              const sent = Number(item.quantity_sent);
              const rec = Number(qty || 0);
              const isMatch = rec === sent;
              return (
                <Text strong style={{ color: isMatch ? '#389e0d' : rec > 0 ? '#fa8c16' : '#999', fontSize: 13 }}>
                  {rec}
                </Text>
              );
            },
          },
          {
            title: 'Variance',
            key: 'variance',
            width: 120,
            align: 'center',
            render: (_, item) => {
              const sent = Number(item.quantity_sent);
              const rec = Number(item.quantity_received || 0);
              const diff = rec - sent;
              if (transfer.status !== 'RECEIVED' && transfer.status !== 'PARTIALLY_RECEIVED') {
                return <span style={{ color: '#999' }}>Pending</span>;
              }
              if (diff === 0) {
                return <Tag color='success'>Exact</Tag>;
              }
              return <Tag color='error'>{diff}</Tag>;
            },
          },
        ]}
      />
    </Card>
  );
};

export default ViewStockTransferModal;
