import { PrinterOutlined } from '@ant-design/icons';
import { Button, Space } from 'antd';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import type { IViewMoneyReceipt } from '../types/moneyReceiptTypes';

type Props = {
  receipt: IViewMoneyReceipt;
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

const PrintMoneyReceipt = ({ receipt, compact = false }: Props) => {
  const { data: appConfigRes } = useGetAppConfigListQuery();
  const appConfig = appConfigRes?.data;
  const companyName = appConfig?.company_name || 'AssetFlow Ltd.';
  const companyPhone = appConfig?.phone || '';
  const companyEmail = appConfig?.email || '';
  const companyAddress = appConfig?.address || '';
  const currencySymbol = appConfig?.currency_symbol || '৳';
  const footerText =
    appConfig?.invoice_footer_text || 'Thank you for your payment.';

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
    const allocationsHtml =
      receipt.allocations && receipt.allocations.length > 0
        ? `<table class="table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th class="right">Invoice Total</th>
                <th class="right">Allocated Amount</th>
              </tr>
            </thead>
            <tbody>
              ${receipt.allocations
                .map(
                  (a) => `<tr>
                    <td>${escapeHtml(a.invoice_number)}</td>
                    <td class="right">${escapeHtml(currencySymbol)}${Number(a.invoice_grand_total || 0).toLocaleString()}</td>
                    <td class="right">${escapeHtml(currencySymbol)}${Number(a.allocated_amount || 0).toLocaleString()}</td>
                  </tr>`,
                )
                .join('')}
            </tbody>
          </table>`
        : receipt.invoice_number || receipt.order_number
          ? `<div class="box">
              <strong>Invoice Reference:</strong> ${escapeHtml(receipt.invoice_number || receipt.order_number)}
              ${
                receipt.order_grand_total !== undefined
                  ? ` &nbsp;|&nbsp; <strong>Invoice Total:</strong> ${escapeHtml(currencySymbol)}${Number(receipt.order_grand_total || 0).toLocaleString()}`
                  : ''
              }
            </div>`
          : `<div class="box"><strong>Receipt Purpose:</strong> Customer Advance Payment</div>`;

    const chequeHtml =
      receipt.payment_type === 'CHEQUE'
        ? `<tr>
            <td class="label">Cheque Details</td>
            <td>${escapeHtml(receipt.cheque_number || '—')} ${receipt.cheque_bank_name ? `(${escapeHtml(receipt.cheque_bank_name)})` : ''} ${receipt.cheque_date ? `— Date: ${escapeHtml(dateAndTimeFormat(receipt.cheque_date, 'DD MMM YYYY'))}` : ''}</td>
          </tr>`
        : '';

    const styles = `
      @page { size: A4; margin: 16mm; }
      body { font-family: Arial, Helvetica, sans-serif; color: #111827; font-size: 13px; margin: 0; }
      .header { display: flex; justify-content: space-between; border-bottom: 2px solid #111827; padding-bottom: 12px; margin-bottom: 16px; }
      .company h1 { margin: 0 0 4px; font-size: 20px; }
      .company p { margin: 2px 0; color: #4b5563; font-size: 12px; }
      .title-block { text-align: right; }
      .title-block h2 { margin: 0 0 4px; font-size: 18px; letter-spacing: 0.5px; }
      .badge { display: inline-block; padding: 3px 8px; border: 1px solid #111827; font-size: 11px; font-weight: bold; }
      .grid { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
      .grid td { padding: 6px 8px; border: 1px solid #d1d5db; }
      .grid td.label { width: 22%; background: #f9fafb; font-weight: bold; color: #374151; }
      .table { width: 100%; border-collapse: collapse; margin: 12px 0; }
      .table th, .table td { border: 1px solid #d1d5db; padding: 7px 8px; text-align: left; }
      .table th { background: #f3f4f6; font-weight: bold; }
      .right { text-align: right !important; }
      .box { border: 1px solid #d1d5db; padding: 10px 12px; background: #f9fafb; margin: 12px 0; }
      .totals { width: 320px; margin-left: auto; border-collapse: collapse; margin-top: 12px; }
      .totals td { padding: 6px 8px; border: 1px solid #d1d5db; }
      .totals tr.net td { font-size: 14px; font-weight: bold; background: #f3f4f6; }
      .signatures { display: flex; justify-content: space-between; margin-top: 56px; }
      .sig-box { width: 200px; border-top: 1px solid #374151; text-align: center; padding-top: 6px; font-size: 12px; }
      .footer { margin-top: 28px; text-align: center; font-size: 11px; color: #6b7280; border-top: 1px dashed #d1d5db; padding-top: 8px; }
    `;

    const bodyHtml = `
      <div class="header">
        <div class="company">
          <h1>${escapeHtml(companyName)}</h1>
          ${companyAddress ? `<p>${escapeHtml(companyAddress)}</p>` : ''}
          ${companyPhone || companyEmail ? `<p>${escapeHtml(companyPhone)} ${companyPhone && companyEmail ? ' | ' : ''} ${escapeHtml(companyEmail)}</p>` : ''}
          ${receipt.branch_name ? `<p><strong>Branch:</strong> ${escapeHtml(receipt.branch_name)}</p>` : ''}
        </div>
        <div class="title-block">
          <h2>MONEY RECEIPT</h2>
          <p style="margin: 2px 0;"><strong>${escapeHtml(receipt.receipt_number)}</strong></p>
          <p style="margin: 2px 0 6px;">Date: ${escapeHtml(dateAndTimeFormat(receipt.payment_date, 'DD MMM YYYY'))}</p>
          <span class="badge">${escapeHtml(receipt.status)}</span>
        </div>
      </div>

      <table class="grid">
        <tr>
          <td class="label">Received From</td>
          <td>${escapeHtml(receipt.customer_name || 'Guest Customer')} ${receipt.customer_code ? `(${escapeHtml(receipt.customer_code)})` : ''}</td>
          <td class="label">Phone</td>
          <td>${escapeHtml(receipt.customer_phone || '—')}</td>
        </tr>
        <tr>
          <td class="label">Payment Method</td>
          <td>${escapeHtml(receipt.payment_type)}</td>
          <td class="label">Deposit Account</td>
          <td>${escapeHtml(receipt.account_name)}${receipt.account_number ? ` (${escapeHtml(receipt.account_number)})` : ''}</td>
        </tr>
        <tr>
          <td class="label">Receipt Mode</td>
          <td>${escapeHtml(receipt.receipt_mode)}</td>
          <td class="label">Reference</td>
          <td>${escapeHtml(receipt.reference || '—')}</td>
        </tr>
        ${chequeHtml}
      </table>

      ${allocationsHtml}

      <table class="totals">
        <tr>
          <td>Received Amount</td>
          <td class="right"><strong>${escapeHtml(currencySymbol)}${Number(receipt.amount || 0).toLocaleString()}</strong></td>
        </tr>
        <tr>
          <td>Gateway / Service Fee</td>
          <td class="right">${escapeHtml(currencySymbol)}${Number(receipt.charge_amount || 0).toLocaleString()}</td>
        </tr>
        <tr class="net">
          <td>Net Deposited</td>
          <td class="right">${escapeHtml(currencySymbol)}${Number(receipt.net_amount || 0).toLocaleString()}</td>
        </tr>
      </table>

      ${receipt.notes ? `<div class="box"><strong>Notes:</strong> ${escapeHtml(receipt.notes)}</div>` : ''}

      <div class="signatures">
        <div class="sig-box">Prepared By (${escapeHtml(receipt.created_by_name || 'System')})</div>
        <div class="sig-box">Customer / Payer Signature</div>
      </div>

      <div class="footer">${escapeHtml(footerText)}</div>
    `;

    openPrintWindow(`Money Receipt ${receipt.receipt_number}`, styles, bodyHtml);
  };

  const handlePrintThermal = () => {
    const allocationsHtml =
      receipt.allocations && receipt.allocations.length > 0
        ? `<hr /><table><thead><tr><th align="left">Invoice</th><th align="right">Allocated</th></tr></thead><tbody>
            ${receipt.allocations
              .map(
                (a) =>
                  `<tr><td>${escapeHtml(a.invoice_number)}</td><td align="right">${escapeHtml(currencySymbol)}${Number(a.allocated_amount || 0).toLocaleString()}</td></tr>`,
              )
              .join('')}
          </tbody></table>`
        : receipt.invoice_number || receipt.order_number
          ? `<div class="row"><span>Invoice #:</span><strong>${escapeHtml(receipt.invoice_number || receipt.order_number)}</strong></div>`
          : `<div class="row"><span>Mode:</span><strong>ADVANCE</strong></div>`;

    const styles = `
      @page { size: 80mm auto; margin: 4mm; }
      body { font-family: monospace; font-size: 12px; color: #000; margin: 0; padding: 4px; width: 72mm; }
      .center { text-align: center; }
      .row { display: flex; justify-content: space-between; font-size: 11px; margin: 2px 0; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; }
      th, td { padding: 2px 0; }
      hr { border: none; border-top: 1px dashed #666; margin: 6px 0; }
    `;

    const bodyHtml = `
      <div class="center">
        <div style="font-size: 15px; font-weight: bold;">${escapeHtml(companyName)}</div>
        ${receipt.branch_name ? `<div style="font-size: 11px;">Branch: ${escapeHtml(receipt.branch_name)}</div>` : ''}
        ${companyPhone ? `<div style="font-size: 10px;">${escapeHtml(companyPhone)}</div>` : ''}
        <div style="font-size: 12px; font-weight: bold; margin-top: 4px;">MONEY RECEIPT</div>
      </div>
      <hr />
      <div class="row"><span>Receipt #:</span><strong>${escapeHtml(receipt.receipt_number)}</strong></div>
      <div class="row"><span>Date:</span><span>${escapeHtml(dateAndTimeFormat(receipt.payment_date, 'DD MMM YYYY'))}</span></div>
      <div class="row"><span>Status:</span><strong>${escapeHtml(receipt.status)}</strong></div>
      <div class="row"><span>Customer:</span><span>${escapeHtml(receipt.customer_name || 'Guest Customer')}</span></div>
      ${receipt.customer_phone ? `<div class="row"><span>Phone:</span><span>${escapeHtml(receipt.customer_phone)}</span></div>` : ''}
      <div class="row"><span>Method:</span><span>${escapeHtml(receipt.payment_type)}</span></div>
      <div class="row"><span>Account:</span><span>${escapeHtml(receipt.account_name)}</span></div>
      ${receipt.cheque_number ? `<div class="row"><span>Cheque #:</span><span>${escapeHtml(receipt.cheque_number)}</span></div>` : ''}
      ${allocationsHtml}
      <hr />
      <div class="row"><span>Received:</span><strong>${escapeHtml(currencySymbol)}${Number(receipt.amount || 0).toLocaleString()}</strong></div>
      ${Number(receipt.charge_amount || 0) > 0 ? `<div class="row"><span>Fee:</span><span>-${escapeHtml(currencySymbol)}${Number(receipt.charge_amount).toLocaleString()}</span></div>` : ''}
      <div class="row" style="font-size: 13px;"><strong>Net Deposited:</strong><strong>${escapeHtml(currencySymbol)}${Number(receipt.net_amount || 0).toLocaleString()}</strong></div>
      <hr />
      <div class="center" style="font-size: 10px;">${escapeHtml(footerText)}</div>
    `;

    openPrintWindow(`Receipt ${receipt.receipt_number}`, styles, bodyHtml);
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
        {compact ? '80mm' : 'Print 80mm'}
      </Button>
    </Space>
  );
};

export default PrintMoneyReceipt;
