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
import { useGetSinglePurchaseQuery } from '../api/purchaseEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import type { IPurchaseItem, IPurchaseLinkedPayment } from '../types/purchaseTypes';

type Props = {
  id: string | number;
};

const ViewPurchase = ({ id }: Props) => {
  const { data, isLoading } = useGetSinglePurchaseQuery(id);
  const purchase = data?.data;

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!purchase) {
    return null;
  }

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'green';
      case 'PARTIALLY_PAID':
        return 'orange';
      case 'UNPAID':
        return 'red';
      default:
        return 'default';
    }
  };

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case 'RECEIVED':
        return 'green';
      case 'PARTIALLY_RECEIVED':
        return 'orange';
      case 'ORDERED':
        return 'blue';
      case 'PENDING':
        return 'gold';
      case 'CANCELLED':
      case 'RETURNED':
        return 'red';
      default:
        return 'default';
    }
  };

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const formatMoney = (val: unknown) =>
    Number(val || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) return;

    const itemRows = (purchase.items || [])
      .map((item, idx) => {
        const lineTotal =
          item.subtotal !== undefined
            ? item.subtotal
            : item.total_cost ??
              Number(item.quantity) *
                Number(item.unit_cost || item.purchase_price || 0);
        const variantLabel = item.variant_name
          ? ` (${escapeHtml(item.variant_name)})`
          : '';
        const returnedText =
          Number(item.returned_quantity || 0) > 0
            ? `<div style="font-size:11px;color:#cf1322;">Returned: ${Number(item.returned_quantity)}</div>`
            : '';
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td>
              <strong>${escapeHtml(item.product_title || '')}</strong>${variantLabel}
              ${item.product_sku ? `<div style="font-size:11px;color:#666;">SKU: ${escapeHtml(item.product_sku)}</div>` : ''}
            </td>
            <td>
              ${item.batch_number ? escapeHtml(item.batch_number) : '-'}
              ${item.expiry_date ? `<div style="font-size:11px;color:#666;">Exp: ${escapeHtml(item.expiry_date.slice(0, 10))}</div>` : ''}
            </td>
            <td style="text-align:center;">
              ${Number(item.quantity)} ${escapeHtml(item.unit_name || '')}
              ${returnedText}
            </td>
            <td style="text-align:right;">৳ ${formatMoney(item.unit_cost ?? item.purchase_price)}</td>
            <td style="text-align:right;"><strong>৳ ${formatMoney(lineTotal)}</strong></td>
          </tr>
        `;
      })
      .join('');

    const paymentRows = (purchase.payments || [])
      .map(
        (pay) => `
          <tr>
            <td>${escapeHtml(pay.payment_number)}</td>
            <td>${escapeHtml(pay.payment_date ? dateAndTimeFormat(pay.payment_date) : '')}</td>
            <td>${escapeHtml(pay.account_name)} (${escapeHtml(pay.account_type)})</td>
            <td>${escapeHtml(pay.payment_method || 'CASH')}</td>
            <td style="text-align:right;">৳ ${formatMoney(pay.amount)}</td>
          </tr>
        `,
      )
      .join('');

    const paymentsSection =
      purchase.payments && purchase.payments.length > 0
        ? `
          <h3 style="margin:20px 0 8px;font-size:14px;">Settlement & Payment Vouchers</h3>
          <table>
            <thead>
              <tr>
                <th>Voucher No</th>
                <th>Date</th>
                <th>Account</th>
                <th>Method</th>
                <th style="text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>${paymentRows}</tbody>
          </table>
        `
        : '';

    const html = `
      <!doctype html>
      <html>
        <head>
          <title>Purchase Invoice - ${escapeHtml(purchase.purchase_number)}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #1f2937; margin: 24px; font-size: 13px; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 12px; margin-bottom: 16px; }
            .title { font-size: 20px; font-weight: 700; margin: 0; }
            .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; margin-bottom: 16px; }
            .meta-item { border-bottom: 1px solid #e5e7eb; padding: 4px 0; }
            .label { color: #6b7280; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #d1d5db; padding: 6px 8px; vertical-align: top; }
            th { background: #f3f4f6; text-align: left; font-weight: 600; }
            .summary { width: 320px; margin-left: auto; margin-top: 16px; }
            .summary-row { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #e5e7eb; }
            .summary-total { font-weight: 700; font-size: 15px; border-top: 2px solid #111827; border-bottom: 2px solid #111827; padding: 6px 0; margin-top: 4px; }
            @media print { body { margin: 12px; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1 class="title">PURCHASE INVOICE / GRN</h1>
              <div style="color:#4b5563;margin-top:4px;">Invoice No: <strong>${escapeHtml(purchase.purchase_number)}</strong></div>
            </div>
            <div style="text-align:right;">
              <div>Order Status: <strong>${escapeHtml(purchase.status)}</strong></div>
              <div>Payment Status: <strong>${escapeHtml(purchase.payment_status)}</strong></div>
              <div>Date: <strong>${escapeHtml(purchase.purchase_date ? dateAndTimeFormat(purchase.purchase_date) : 'N/A')}</strong></div>
            </div>
          </div>
          <div class="meta">
            <div class="meta-item"><span class="label">Supplier:</span> <strong>${escapeHtml(purchase.supplier_name)}</strong>${purchase.supplier_company ? ` (${escapeHtml(purchase.supplier_company)})` : ''}${purchase.supplier_phone ? ` - ${escapeHtml(purchase.supplier_phone)}` : ''}</div>
            <div class="meta-item"><span class="label">Branch:</span> ${escapeHtml(purchase.branch_name || 'All / Central')}</div>
            <div class="meta-item"><span class="label">Warehouse:</span> ${escapeHtml(purchase.warehouse_name || 'N/A')}</div>
            ${purchase.notes ? `<div class="meta-item"><span class="label">Notes:</span> ${escapeHtml(purchase.notes)}</div>` : ''}
          </div>
          <table>
            <thead>
              <tr>
                <th style="width:40px;text-align:center;">#</th>
                <th>Product</th>
                <th style="width:130px;">Batch / Expiry</th>
                <th style="width:110px;text-align:center;">Quantity</th>
                <th style="width:110px;text-align:right;">Unit Cost</th>
                <th style="width:120px;text-align:right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
          </table>
          <div class="summary">
            <div class="summary-row"><span>Subtotal</span><span>৳ ${formatMoney(purchase.subtotal_amount)}</span></div>
            <div class="summary-row"><span>Discount</span><span>- ৳ ${formatMoney(purchase.discount_amount)}</span></div>
            <div class="summary-row"><span>Shipping Cost</span><span>+ ৳ ${formatMoney(purchase.shipping_cost)}</span></div>
            <div class="summary-row summary-total"><span>Grand Total</span><span>৳ ${formatMoney(purchase.grand_total || purchase.grand_total_amount)}</span></div>
            <div class="summary-row"><span>Paid Amount</span><span>৳ ${formatMoney(purchase.paid_amount)}</span></div>
            <div class="summary-row"><span>Due Payable</span><span>৳ ${formatMoney(purchase.due_amount)}</span></div>
          </div>
          ${paymentsSection}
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
      title={
        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <span>Purchase Invoice Details</span>
          <Button
            type='primary'
            size='small'
            icon={<PrinterOutlined />}
            onClick={handlePrint}
          >
            Print Invoice / GRN
          </Button>
        </Space>
      }
    >
      <Descriptions bordered column={2} size='small'>
        <Descriptions.Item label='Invoice Number'>
          <strong style={{ fontSize: 15, color: '#0958d9' }}>
            {purchase.purchase_number}
          </strong>
        </Descriptions.Item>
        <Descriptions.Item label='Order Status'>
          <Tag color={getOrderStatusColor(purchase.status)}>
            {purchase.status}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Payment Status'>
          <Tag color={getPaymentStatusColor(purchase.payment_status)}>
            {purchase.payment_status}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Supplier'>
          <div>
            <strong>{purchase.supplier_name}</strong>
            {purchase.supplier_company && <div>{purchase.supplier_company}</div>}
            {purchase.supplier_phone && <div style={{ color: '#888' }}>{purchase.supplier_phone}</div>}
          </div>
        </Descriptions.Item>
        <Descriptions.Item label='Branch'>
          {purchase.branch_name || 'All / Central'}
        </Descriptions.Item>
        <Descriptions.Item label='Warehouse'>
          <strong>{purchase.warehouse_name || 'N/A'}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Purchase Date'>
          {purchase.purchase_date ? dateAndTimeFormat(purchase.purchase_date) : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Subtotal'>
          ৳ {Number(purchase.subtotal_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </Descriptions.Item>
        <Descriptions.Item label='Discount'>
          - ৳ {Number(purchase.discount_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </Descriptions.Item>
        <Descriptions.Item label='Shipping Cost'>
          + ৳ {Number(purchase.shipping_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </Descriptions.Item>
        <Descriptions.Item label='Grand Total'>
          <strong style={{ fontSize: 16, color: '#0958d9' }}>
            ৳ {Number(purchase.grand_total || purchase.grand_total_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </strong>
        </Descriptions.Item>
        <Descriptions.Item label='Paid Amount'>
          <strong style={{ color: '#52c41a' }}>
            ৳ {Number(purchase.paid_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </strong>
        </Descriptions.Item>
        <Descriptions.Item label='Due Payable'>
          <strong style={{ color: Number(purchase.due_amount || 0) > 0 ? '#ff4d4f' : '#52c41a' }}>
            ৳ {Number(purchase.due_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </strong>
        </Descriptions.Item>
        {purchase.notes && (
          <Descriptions.Item label='Notes' span={2}>
            {purchase.notes}
          </Descriptions.Item>
        )}
      </Descriptions>

      <Typography.Title level={5} style={{ marginTop: 20, marginBottom: 8 }}>
        Purchased Line Items
      </Typography.Title>

      <Table<IPurchaseItem>
        dataSource={purchase.items}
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
            title: 'Batch / Expiry',
            key: 'batch',
            width: 140,
            render: (_t, record) => (
              <div>
                <div>{record.batch_number || '-'}</div>
                {record.expiry_date && (
                  <div style={{ fontSize: 11, color: '#64748b' }}>
                    Exp: {record.expiry_date.slice(0, 10)}
                  </div>
                )}
              </div>
            ),
          },
          {
            title: 'Quantity',
            dataIndex: 'quantity',
            key: 'quantity',
            width: 150,
            align: 'center',
            render: (qty, record) => (
              <div>
                <strong>{Number(qty)}</strong> {record.unit_name || ''}
                {Number(record.conversion_factor || 1) > 1 && record.base_quantity !== undefined && (
                  <div style={{ fontSize: 11, color: '#64748b' }}>
                    (= {Number(record.base_quantity)} Base)
                  </div>
                )}
                {Number(record.returned_quantity || 0) > 0 && (
                  <div style={{ fontSize: 11, color: '#cf1322' }}>
                    Returned: {Number(record.returned_quantity)} Base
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
            render: (val, record) => `৳ ${Number(val !== undefined ? val : record.purchase_price || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          },
          {
            title: 'Line Subtotal',
            dataIndex: 'subtotal',
            key: 'subtotal',
            width: 130,
            align: 'right',
            render: (val, record) => {
              const total = val !== undefined ? val : (record.total_cost ?? Number(record.quantity) * Number(record.unit_cost || record.purchase_price || 0));
              return (
                <strong>
                  ৳ {Number(total || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </strong>
              );
            },
          },
        ]}
      />

      {purchase.payments && purchase.payments.length > 0 && (
        <>
          <Typography.Title level={5} style={{ marginTop: 20, marginBottom: 8 }}>
            Settlement & Payment Vouchers
          </Typography.Title>
          <Table<IPurchaseLinkedPayment>
            dataSource={purchase.payments}
            rowKey='id'
            pagination={false}
            size='small'
            bordered
            columns={[
              {
                title: 'Voucher No',
                dataIndex: 'payment_number',
                key: 'payment_number',
                width: 140,
                render: (text) => <strong style={{ color: '#0958d9' }}>{text}</strong>,
              },
              {
                title: 'Date',
                dataIndex: 'payment_date',
                key: 'payment_date',
                width: 130,
                render: (text) => dateAndTimeFormat(text),
              },
              {
                title: 'Account',
                key: 'account',
                render: (_t, r) => `${r.account_name} (${r.account_type})`,
              },
              {
                title: 'Method',
                dataIndex: 'payment_method',
                key: 'payment_method',
                width: 100,
                render: (val) => <Tag color='purple'>{val || 'CASH'}</Tag>,
              },
              {
                title: 'Amount',
                dataIndex: 'amount',
                key: 'amount',
                width: 130,
                align: 'right',
                render: (val) => (
                  <strong style={{ color: '#52c41a' }}>
                    ৳ {Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </strong>
                ),
              },
            ]}
          />
        </>
      )}
    </Card>
  );
};

export default ViewPurchase;
