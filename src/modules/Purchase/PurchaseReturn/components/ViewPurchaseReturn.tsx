import { PrinterOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Descriptions,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useGetSinglePurchaseReturnQuery } from '../api/purchaseReturnEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import type { IPurchaseReturnItem } from '../types/purchaseReturnTypes';

type Props = {
  id: string | number;
};

const ViewPurchaseReturn = ({ id }: Props) => {
  const { data, isLoading } = useGetSinglePurchaseReturnQuery(id);
  const purchaseReturn = data?.data;

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!purchaseReturn) {
    return null;
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'green';
      case 'APPROVED':
        return 'blue';
      case 'PENDING':
        return 'gold';
      case 'CANCELLED':
        return 'red';
      default:
        return 'default';
    }
  };

  const netPayableAdjustment = Math.max(
    0,
    Number(purchaseReturn.total_amount || 0) - Number(purchaseReturn.refund_amount || 0),
  );

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) return;

    const itemRows = (purchaseReturn.items || [])
      .map((item, idx) => {
        const lineTotal =
          item.total_cost !== undefined
            ? item.total_cost
            : Number(item.quantity) * Number(item.unit_cost);
        const uomText = item.unit_name ? ` ${item.unit_name}` : '';
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td>
              <strong>${item.product_title}</strong>
              ${item.variant_name ? ` (${item.variant_name})` : ''}
              ${item.product_sku ? `<div style="font-size:11px;color:#666;">SKU: ${item.product_sku}</div>` : ''}
            </td>
            <td style="text-align:center;">${Number(item.quantity)}${uomText}</td>
            <td style="text-align:right;">৳ ${Number(item.unit_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            <td style="text-align:right;">৳ ${Number(lineTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            <td>${item.reason || '-'}</td>
          </tr>
        `;
      })
      .join('');

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Debit Note - ${purchaseReturn.return_number}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #1f2937; margin: 24px; font-size: 13px; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 12px; margin-bottom: 16px; }
            .title { font-size: 20px; font-weight: 700; color: #0958d9; margin: 0; }
            .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; margin-bottom: 16px; }
            .meta-row { display: flex; justify-content: space-between; border-bottom: 1px dashed #e5e7eb; padding: 4px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; }
            th, td { border: 1px solid #d1d5db; padding: 8px; }
            th { background: #f3f4f6; text-align: left; font-weight: 600; }
            .summary { margin-top: 16px; margin-left: auto; width: 320px; }
            .summary-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #e5e7eb; }
            .signatures { display: flex; justify-content: space-between; margin-top: 64px; }
            .sig-box { width: 180px; text-align: center; border-top: 1px solid #374151; padding-top: 6px; font-size: 12px; }
            @media print { body { margin: 12px; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1 class="title">PURCHASE RETURN / DEBIT NOTE</h1>
              <div>Return No: <strong>${purchaseReturn.return_number}</strong></div>
            </div>
            <div style="text-align:right;">
              <div>Status: <strong>${purchaseReturn.status}</strong></div>
              <div>Date: ${purchaseReturn.return_date ? dateAndTimeFormat(purchaseReturn.return_date) : 'N/A'}</div>
            </div>
          </div>
          <div class="meta-grid">
            <div class="meta-row"><span>Supplier:</span><strong>${purchaseReturn.supplier_name}${purchaseReturn.supplier_phone ? ` (${purchaseReturn.supplier_phone})` : ''}</strong></div>
            <div class="meta-row"><span>Purchase Invoice:</span><strong>${purchaseReturn.purchase_number}</strong></div>
            <div class="meta-row"><span>Branch:</span><strong>${purchaseReturn.branch_name || 'Central / All'}</strong></div>
            <div class="meta-row"><span>Warehouse:</span><strong>${purchaseReturn.warehouse_name || 'N/A'}</strong></div>
            <div class="meta-row"><span>Refund Account:</span><strong>${purchaseReturn.payment_account_name || 'Balance Adjustment'}</strong></div>
          </div>
          ${purchaseReturn.reason ? `<div style="margin-bottom:12px;"><strong>Reason / Notes:</strong> ${purchaseReturn.reason}</div>` : ''}
          <table>
            <thead>
              <tr>
                <th style="width:40px;text-align:center;">#</th>
                <th>Product</th>
                <th style="width:110px;text-align:center;">Returned Qty</th>
                <th style="width:120px;text-align:right;">Unit Cost</th>
                <th style="width:120px;text-align:right;">Line Total</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
          </table>
          <div class="summary">
            <div class="summary-row"><span>Total Return Value:</span><strong>৳ ${Number(purchaseReturn.total_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></div>
            <div class="summary-row"><span>Cash / Bank Refund:</span><strong>৳ ${Number(purchaseReturn.refund_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></div>
            <div class="summary-row"><span>Payable Reduction:</span><strong>৳ ${netPayableAdjustment.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></div>
          </div>
          <div class="signatures">
            <div class="sig-box">Prepared By</div>
            <div class="sig-box">Authorized Signature</div>
            <div class="sig-box">Supplier Acknowledgment</div>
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
    <Card size='small' className='modal-container'>
      <Space style={{ width: '100%', justifyContent: 'flex-end', marginBottom: 12 }}>
        <Button type='primary' icon={<PrinterOutlined />} onClick={handlePrint}>
          Print Debit Note
        </Button>
      </Space>

      <Descriptions bordered column={2} size='small'>
        <Descriptions.Item label='Return Number'>
          <strong style={{ fontSize: 15, color: '#0958d9' }}>
            {purchaseReturn.return_number}
          </strong>
        </Descriptions.Item>
        <Descriptions.Item label='Purchase Invoice'>
          <strong>{purchaseReturn.purchase_number}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Status'>
          <Tag color={getStatusColor(purchaseReturn.status)}>
            {purchaseReturn.status}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Return Date'>
          {purchaseReturn.return_date ? dateAndTimeFormat(purchaseReturn.return_date) : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Supplier'>
          <div>
            <strong>{purchaseReturn.supplier_name}</strong>
            {purchaseReturn.supplier_phone && (
              <div style={{ color: '#888' }}>{purchaseReturn.supplier_phone}</div>
            )}
          </div>
        </Descriptions.Item>
        <Descriptions.Item label='Branch'>
          {purchaseReturn.branch_name || 'Central / All'}
        </Descriptions.Item>
        <Descriptions.Item label='Warehouse'>
          <strong>{purchaseReturn.warehouse_name || 'N/A'}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Refund Deposit Account'>
          {purchaseReturn.payment_account_name || 'None / Balance Adjustment'}
        </Descriptions.Item>
        <Descriptions.Item label='Total Return Value'>
          <strong style={{ color: '#ff4d4f', fontSize: 16 }}>
            ৳ {Number(purchaseReturn.total_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </strong>
        </Descriptions.Item>
        <Descriptions.Item label='Cash / Bank Refund'>
          <strong style={{ color: '#52c41a', fontSize: 16 }}>
            ৳ {Number(purchaseReturn.refund_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </strong>
        </Descriptions.Item>
        {purchaseReturn.reason && (
          <Descriptions.Item label='Reason / Notes' span={2}>
            {purchaseReturn.reason}
          </Descriptions.Item>
        )}
      </Descriptions>

      <Typography.Title level={5} style={{ marginTop: 20, marginBottom: 8 }}>
        Returned Line Items
      </Typography.Title>

      <Table<IPurchaseReturnItem>
        dataSource={purchaseReturn.items}
        rowKey='id'
        pagination={false}
        size='small'
        bordered
        columns={[
          {
            title: '#',
            key: 'index',
            width: 50,
            align: 'center',
            render: (_t, _r, index) => index + 1,
          },
          {
            title: 'Product Title',
            key: 'product_title',
            dataIndex: 'product_title',
            render: (title, record) => (
              <div>
                <strong>{title}</strong>
                {record.variant_name && <span style={{ color: '#888' }}> ({record.variant_name})</span>}
                {record.product_sku && <div style={{ fontSize: 12, color: '#999' }}>SKU: {record.product_sku}</div>}
              </div>
            ),
          },
          {
            title: 'Returned Qty',
            dataIndex: 'quantity',
            key: 'quantity',
            width: 130,
            align: 'center',
            render: (val, record) => (
              <div>
                <strong>
                  {Number(val || 0)} {record.unit_name || ''}
                </strong>
                {record.conversion_factor && Number(record.conversion_factor) !== 1 && (
                  <div style={{ fontSize: 11, color: '#888' }}>
                    Base: {Number(record.base_quantity || 0)}
                  </div>
                )}
              </div>
            ),
          },
          {
            title: 'Unit Cost',
            dataIndex: 'unit_cost',
            key: 'unit_cost',
            width: 120,
            align: 'right',
            render: (val) => `৳ ${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          },
          {
            title: 'Line Total',
            dataIndex: 'total_cost',
            key: 'total_cost',
            width: 130,
            align: 'right',
            render: (val, record) => {
              const amount = val !== undefined ? val : Number(record.quantity) * Number(record.unit_cost);
              return (
                <strong style={{ color: '#ff4d4f' }}>
                  ৳ {Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </strong>
              );
            },
          },
          {
            title: 'Reason',
            dataIndex: 'reason',
            key: 'reason',
            render: (text) => text || '-',
          },
        ]}
      />
    </Card>
  );
};

export default ViewPurchaseReturn;
