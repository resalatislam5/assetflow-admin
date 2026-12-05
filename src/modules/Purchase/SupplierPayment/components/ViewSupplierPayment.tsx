import { PrinterOutlined } from '@ant-design/icons';
import { Button, Card, Descriptions, Flex, Spin, Tag } from 'antd';
import { useAppSelector } from '../../../../app/hooks/hooks';
import { useGetSingleSupplierPaymentQuery } from '../api/supplierPaymentEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { ImagePreview } from '../../../../common/components/Image';

type Props = {
  id: string | number;
};

const escapeHtml = (value: unknown): string => {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const ViewSupplierPayment = ({ id }: Props) => {
  const { user } = useAppSelector((state) => state.auth);
  const { data, isLoading } = useGetSingleSupplierPaymentQuery(id);
  const payment = data?.data;

  const handlePrintVoucher = () => {
    if (!payment) return;

    const printWindow = window.open('', '_blank', 'width=850,height=700');
    if (!printWindow) return;

    const companyName = escapeHtml(user?.company_name || 'AssetFlow');
    const companyAddress = escapeHtml(user?.address || '');
    const companyPhone = escapeHtml(user?.phone || user?.phone_2 || '');
    const formattedAmount = Number(payment.amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const formattedDate = escapeHtml(
      payment.payment_date ? dateAndTimeFormat(payment.payment_date) : 'N/A',
    );

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Payment Voucher - ${escapeHtml(payment.payment_number)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1f2937; margin: 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 16px; margin-bottom: 24px; }
    .company h1 { margin: 0 0 4px 0; font-size: 22px; }
    .company p { margin: 2px 0; font-size: 13px; color: #4b5563; }
    .voucher-title { text-align: right; }
    .voucher-title h2 { margin: 0 0 4px 0; font-size: 18px; color: #0958d9; text-transform: uppercase; }
    .voucher-title p { margin: 2px 0; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th, td { border: 1px solid #d1d5db; padding: 10px 12px; text-align: left; font-size: 14px; }
    th { background: #f9fafb; width: 22%; color: #374151; }
    .amount-box { background: #fef2f2; border: 1px solid #fecaca; padding: 14px 18px; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 36px; }
    .amount-label { font-size: 15px; font-weight: 600; color: #991b1b; }
    .amount-value { font-size: 22px; font-weight: 700; color: #cf1322; }
    .signatures { display: flex; justify-content: space-between; margin-top: 64px; gap: 24px; }
    .sig-block { flex: 1; text-align: center; border-top: 1px solid #374151; padding-top: 8px; font-size: 13px; color: #374151; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="company">
      <h1>${companyName}</h1>
      ${companyAddress ? `<p>${companyAddress}</p>` : ''}
      ${companyPhone ? `<p>${companyPhone}</p>` : ''}
    </div>
    <div class="voucher-title">
      <h2>Supplier Payment Voucher</h2>
      <p><strong>Voucher No:</strong> ${escapeHtml(payment.payment_number)}</p>
      <p><strong>Date:</strong> ${formattedDate}</p>
    </div>
  </div>

  <table>
    <tr>
      <th>Supplier</th>
      <td>${escapeHtml(payment.supplier_name)}${payment.supplier_phone ? ` (${escapeHtml(payment.supplier_phone)})` : ''}</td>
      <th>Branch</th>
      <td>${escapeHtml(payment.branch_name || 'Central / All')}</td>
    </tr>
    <tr>
      <th>Disbursement Account</th>
      <td>${escapeHtml(payment.account_name)} (${escapeHtml(payment.account_type)})</td>
      <th>Payment Method</th>
      <td>${escapeHtml(payment.payment_method || 'CASH')}</td>
    </tr>
    <tr>
      <th>Purchase Invoice</th>
      <td>${escapeHtml(payment.purchase_number || 'General Payment')}</td>
      <th>Reference</th>
      <td>${escapeHtml(payment.reference || 'N/A')}</td>
    </tr>
    <tr>
      <th>Created By</th>
      <td>${escapeHtml(payment.created_by_name || 'N/A')}</td>
      <th>Notes</th>
      <td>${escapeHtml(payment.notes || 'N/A')}</td>
    </tr>
  </table>

  <div class="amount-box">
    <span class="amount-label">Total Disbursed Amount</span>
    <span class="amount-value">&#2547; ${escapeHtml(formattedAmount)}</span>
  </div>

  <div class="signatures">
    <div class="sig-block">Prepared By</div>
    <div class="sig-block">Approved By</div>
    <div class="sig-block">Supplier / Received By</div>
  </div>
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!payment) {
    return null;
  }

  return (
    <Card size='small' className='modal-container'>
      <Flex justify='flex-end' style={{ marginBottom: 12 }}>
        <Button icon={<PrinterOutlined />} onClick={handlePrintVoucher}>
          Print Voucher
        </Button>
      </Flex>
      <Descriptions bordered column={2} size='small'>
        <Descriptions.Item label='Voucher Number'>
          <strong style={{ color: '#0958d9', fontSize: 15 }}>
            {payment.payment_number}
          </strong>
        </Descriptions.Item>
        <Descriptions.Item label='Payment Date'>
          {payment.payment_date ? dateAndTimeFormat(payment.payment_date) : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Supplier'>
          <div>
            <strong>{payment.supplier_name}</strong>
            {payment.supplier_phone && (
              <div style={{ color: '#888' }}>{payment.supplier_phone}</div>
            )}
          </div>
        </Descriptions.Item>
        <Descriptions.Item label='Branch'>
          {payment.branch_name || 'Central / All'}
        </Descriptions.Item>
        <Descriptions.Item label='Disbursement Account'>
          <div>
            <strong>{payment.account_name}</strong>
            <div>
              <Tag color='blue'>{payment.account_type}</Tag>
            </div>
          </div>
        </Descriptions.Item>
        <Descriptions.Item label='Payment Method'>
          <Tag color='purple'>{payment.payment_method || 'CASH'}</Tag>
        </Descriptions.Item>
        {payment.purchase_number && (
          <Descriptions.Item label='Purchase Invoice'>
            <Tag color='blue' style={{ fontSize: 13, padding: '2px 8px' }}>
              {payment.purchase_number}
            </Tag>
          </Descriptions.Item>
        )}
        <Descriptions.Item
          label='Disbursed Amount'
          span={payment.purchase_number ? 1 : 2}
        >
          <strong style={{ fontSize: 18, color: '#ff4d4f' }}>
            ৳{' '}
            {Number(payment.amount || 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
            })}
          </strong>
        </Descriptions.Item>
        <Descriptions.Item label='Reference / Cheque'>
          {payment.reference || 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Created By'>
          {payment.created_by_name || 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Created At' span={2}>
          {payment.created_at ? dateAndTimeFormat(payment.created_at) : 'N/A'}
        </Descriptions.Item>
        {payment.image && (
          <Descriptions.Item label='Receipt Attachment' span={2}>
            <ImagePreview
              src={payment.image}
              alt='Payment Receipt'
              width={120}
              height={120}
            />
          </Descriptions.Item>
        )}
        {payment.notes && (
          <Descriptions.Item label='Notes' span={2}>
            {payment.notes}
          </Descriptions.Item>
        )}
      </Descriptions>
    </Card>
  );
};

export default ViewSupplierPayment;
