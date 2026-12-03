import { PrinterOutlined } from '@ant-design/icons';
import { Button, Space } from 'antd';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import type { ICustomerRefundDetail } from '../types/customerRefundTypes';

type Props = {
  record: ICustomerRefundDetail;
  compact?: boolean;
};

const escapeHtml = (value?: string | number | null): string => {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const PrintRefundVoucher = ({ record, compact = false }: Props) => {
  const { data: appConfigRes } = useGetAppConfigListQuery();
  const appConfig = appConfigRes?.data;
  const companyName = appConfig?.company_name || 'AssetFlow Ltd.';
  const companyPhone = appConfig?.phone || '';
  const companyEmail = appConfig?.email || '';
  const companyAddress = appConfig?.address || '';
  const currencySymbol = appConfig?.currency_symbol || '৳';
  const footerText =
    appConfig?.invoice_footer_text || 'Thank you for your business.';

  const openPrintWindow = (title: string, styles: string, bodyHtml: string) => {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!DOCTYPE html><html><head><title>${escapeHtml(title)}</title><style>${styles}</style></head><body>${bodyHtml}</body></html>`,
    );
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const handlePrintA4 = () => {
    const styles = `
      @page { size: A4; margin: 16mm; }
      body { font-family: Arial, Helvetica, sans-serif; color: #111827; font-size: 13px; margin: 0; }
      .header { display: flex; justify-content: space-between; border-bottom: 2px solid #111827; padding-bottom: 12px; margin-bottom: 16px; }
      .company h1 { margin: 0 0 4px; font-size: 20px; }
      .company p { margin: 2px 0; color: #4b5563; font-size: 12px; }
      .title-block { text-align: right; }
      .title-block h2 { margin: 0 0 4px; font-size: 18px; letter-spacing: 0.5px; }
      .badge { display: inline-block; padding: 3px 8px; border: 1px solid #111827; font-size: 11px; font-weight: bold; }
      .grid { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
      .grid td { padding: 7px 10px; border: 1px solid #d1d5db; }
      .grid td.label { width: 22%; background: #f9fafb; font-weight: bold; color: #374151; }
      .totals { width: 340px; margin-left: auto; border-collapse: collapse; margin-top: 12px; }
      .totals td { padding: 7px 10px; border: 1px solid #d1d5db; }
      .totals td.right { text-align: right; font-weight: 600; }
      .totals tr.net td { font-size: 14px; font-weight: bold; background: #f3f4f6; }
      .box { border: 1px solid #d1d5db; padding: 10px 12px; background: #f9fafb; margin: 14px 0; }
      .signatures { display: flex; justify-content: space-between; margin-top: 64px; }
      .sig-box { width: 200px; border-top: 1px solid #374151; text-align: center; padding-top: 6px; font-size: 12px; }
      .footer { margin-top: 28px; text-align: center; font-size: 11px; color: #6b7280; border-top: 1px dashed #d1d5db; padding-top: 8px; }
    `;

    const bodyHtml = `
      <div class="header">
        <div class="company">
          <h1>${escapeHtml(companyName)}</h1>
          ${companyAddress ? `<p>${escapeHtml(companyAddress)}</p>` : ''}
          ${companyPhone || companyEmail ? `<p>${escapeHtml(companyPhone)} ${companyPhone && companyEmail ? ' | ' : ''} ${escapeHtml(companyEmail)}</p>` : ''}
          ${record.branch_name ? `<p><strong>Branch:</strong> ${escapeHtml(record.branch_name)}</p>` : ''}
        </div>
        <div class="title-block">
          <h2>CUSTOMER REFUND VOUCHER</h2>
          <p style="margin: 2px 0;"><strong>${escapeHtml(record.refund_number)}</strong></p>
          <p style="margin: 2px 0 6px;">Date: ${escapeHtml(dateAndTimeFormat(record.refund_date, 'DD MMM YYYY'))}</p>
          <span class="badge">${escapeHtml(record.status)}</span>
        </div>
      </div>

      <table class="grid">
        <tr>
          <td class="label">Customer</td>
          <td>${escapeHtml(record.customer_name || 'N/A')} ${record.customer_code ? `(${escapeHtml(record.customer_code)})` : ''}</td>
          <td class="label">Phone</td>
          <td>${escapeHtml(record.customer_phone || '—')}</td>
        </tr>
        <tr>
          <td class="label">Invoice #</td>
          <td>${escapeHtml(record.invoice_number || 'Direct Advance')}</td>
          <td class="label">Return #</td>
          <td>${escapeHtml(record.return_number || '—')}</td>
        </tr>
        <tr>
          <td class="label">Payment Method</td>
          <td>${escapeHtml(record.payment_type)}</td>
          <td class="label">Disbursed From</td>
          <td>${escapeHtml(record.account_name)}${record.account_type ? ` (${escapeHtml(record.account_type)})` : ''}</td>
        </tr>
        <tr>
          <td class="label">Refund Reason</td>
          <td>${escapeHtml(record.refund_reason)}</td>
          <td class="label">Reference / TrxID</td>
          <td>${escapeHtml(record.reference || '—')}</td>
        </tr>
        <tr>
          <td class="label">Customer Account</td>
          <td colspan="3">${escapeHtml(record.customer_account_details || '—')}</td>
        </tr>
      </table>

      <table class="totals">
        <tr>
          <td>Refund Amount</td>
          <td class="right">${escapeHtml(currencySymbol)}${Number(record.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td>Transfer Charge</td>
          <td class="right">${escapeHtml(currencySymbol)}${Number(record.charge_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        </tr>
        <tr class="net">
          <td>Total Outflow</td>
          <td class="right">${escapeHtml(currencySymbol)}${Number(record.net_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        </tr>
      </table>

      ${record.notes ? `<div class="box"><strong>Notes:</strong> ${escapeHtml(record.notes)}</div>` : ''}

      <div class="signatures">
        <div class="sig-box">Prepared By (${escapeHtml(record.created_by_name || 'System')})</div>
        <div class="sig-box">Customer Signature</div>
      </div>

      <div class="footer">${escapeHtml(footerText)}</div>
    `;

    openPrintWindow(`Refund Voucher ${record.refund_number}`, styles, bodyHtml);
  };

  const handlePrintThermal = () => {
    const styles = `
      @page { size: 80mm auto; margin: 4mm; }
      body { font-family: monospace; font-size: 12px; color: #000; margin: 0; padding: 4px; width: 72mm; }
      .center { text-align: center; }
      .row { display: flex; justify-content: space-between; font-size: 11px; margin: 2px 0; }
      hr { border: none; border-top: 1px dashed #666; margin: 6px 0; }
    `;

    const bodyHtml = `
      <div class="center">
        <div style="font-size: 15px; font-weight: bold;">${escapeHtml(companyName)}</div>
        ${record.branch_name ? `<div style="font-size: 11px;">Branch: ${escapeHtml(record.branch_name)}</div>` : ''}
        ${companyPhone ? `<div style="font-size: 10px;">${escapeHtml(companyPhone)}</div>` : ''}
        <div style="font-size: 12px; font-weight: bold; margin-top: 4px;">REFUND VOUCHER</div>
      </div>
      <hr />
      <div class="row"><span>Voucher #:</span><strong>${escapeHtml(record.refund_number)}</strong></div>
      <div class="row"><span>Date:</span><span>${escapeHtml(dateAndTimeFormat(record.refund_date, 'DD MMM YYYY'))}</span></div>
      <div class="row"><span>Status:</span><strong>${escapeHtml(record.status)}</strong></div>
      <div class="row"><span>Customer:</span><span>${escapeHtml(record.customer_name || 'N/A')}</span></div>
      ${record.invoice_number ? `<div class="row"><span>Invoice #:</span><span>${escapeHtml(record.invoice_number)}</span></div>` : ''}
      <div class="row"><span>Method:</span><span>${escapeHtml(record.payment_type)}</span></div>
      <div class="row"><span>Account:</span><span>${escapeHtml(record.account_name)}</span></div>
      <hr />
      <div class="row"><span>Refund Amount:</span><strong>${escapeHtml(currencySymbol)}${Number(record.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></div>
      ${Number(record.charge_amount || 0) > 0 ? `<div class="row"><span>Transfer Charge:</span><span>${escapeHtml(currencySymbol)}${Number(record.charge_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>` : ''}
      <div class="row" style="font-size: 13px;"><strong>Total Outflow:</strong><strong>${escapeHtml(currencySymbol)}${Number(record.net_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></div>
      <hr />
      <div class="center" style="font-size: 10px;">${escapeHtml(footerText)}</div>
    `;

    openPrintWindow(`Refund ${record.refund_number}`, styles, bodyHtml);
  };

  return (
    <Space size='small'>
      <Button
        size={compact ? 'small' : 'middle'}
        icon={<PrinterOutlined />}
        onClick={handlePrintA4}
      >
        {compact ? 'A4' : 'Print A4'}
      </Button>
      <Button
        size={compact ? 'small' : 'middle'}
        type='primary'
        icon={<PrinterOutlined />}
        onClick={handlePrintThermal}
      >
        {compact ? 'POS' : 'Thermal'}
      </Button>
    </Space>
  );
};

export default PrintRefundVoucher;
