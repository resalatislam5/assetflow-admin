import { PrinterOutlined } from '@ant-design/icons';
import { Button, Space } from 'antd';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import type { IInvoiceReturn } from '../types/invoiceReturnTypes';

type Props = {
  record: IInvoiceReturn;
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

const PrintReturnCreditNote = ({ record, compact = false }: Props) => {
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
    const items = record.items || [];
    const itemsHtml = items
      .map(
        (it, idx) => `<tr>
          <td>${idx + 1}</td>
          <td>
            <strong>${escapeHtml(it.product_title)}</strong>
            ${it.variant_name ? ` (${escapeHtml(it.variant_name)})` : ''}
            ${it.batch_number ? `<br/><small>Batch: ${escapeHtml(it.batch_number)}</small>` : ''}
            ${it.serial_numbers && it.serial_numbers.length > 0 ? `<br/><small>Serials: ${escapeHtml(it.serial_numbers.join(', '))}</small>` : ''}
          </td>
          <td>${escapeHtml(it.sku)}</td>
          <td>${escapeHtml(it.item_condition || 'GOOD')}</td>
          <td class="right">${Number(it.quantity || 0)} ${escapeHtml(it.unit_name || '')}</td>
          <td class="right">${escapeHtml(currencySymbol)}${Number(it.refund_amount || 0).toLocaleString()}</td>
        </tr>`,
      )
      .join('');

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
      .table th, .table td { border: 1px solid #d1d5db; padding: 7px 8px; text-align: left; vertical-align: top; }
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
          ${record.branch_name ? `<p><strong>Branch:</strong> ${escapeHtml(record.branch_name)}</p>` : ''}
        </div>
        <div class="title-block">
          <h2>CREDIT NOTE / RETURN</h2>
          <p style="margin: 2px 0;"><strong>${escapeHtml(record.return_number)}</strong></p>
          <p style="margin: 2px 0 6px;">Date: ${escapeHtml(dateAndTimeFormat(record.return_date || record.created_at, 'DD MMM YYYY'))}</p>
          <span class="badge">${escapeHtml(record.status)}</span>
        </div>
      </div>

      <table class="grid">
        <tr>
          <td class="label">Customer</td>
          <td>${escapeHtml(record.customer_name || 'Guest Customer')} ${record.customer_code ? `(${escapeHtml(record.customer_code)})` : ''}</td>
          <td class="label">Phone</td>
          <td>${escapeHtml(record.customer_phone || '—')}</td>
        </tr>
        <tr>
          <td class="label">Invoice #</td>
          <td>${escapeHtml(record.invoice_number || '—')}</td>
          <td class="label">Return Reason</td>
          <td>${escapeHtml(record.return_reason)}</td>
        </tr>
        <tr>
          <td class="label">Refund Status</td>
          <td>${escapeHtml(record.refund_status)}</td>
          <td class="label">Warehouse</td>
          <td>${escapeHtml(record.warehouse_name || 'Central')}</td>
        </tr>
      </table>

      <table class="table">
        <thead>
          <tr>
            <th>#</th>
            <th>Product</th>
            <th>SKU</th>
            <th>Condition</th>
            <th class="right">Qty</th>
            <th class="right">Credit / Refund</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>

      <table class="totals">
        <tr class="net">
          <td>Total Return Credit</td>
          <td class="right">${escapeHtml(currencySymbol)}${Number(record.refund_amount || 0).toLocaleString()}</td>
        </tr>
      </table>

      ${record.notes ? `<div class="box"><strong>Notes:</strong> ${escapeHtml(record.notes)}</div>` : ''}

      <div class="signatures">
        <div class="sig-box">Prepared By (${escapeHtml(record.processed_by_name || 'System')})</div>
        <div class="sig-box">Customer Signature</div>
      </div>

      <div class="footer">${escapeHtml(footerText)}</div>
    `;

    openPrintWindow(`Credit Note ${record.return_number}`, styles, bodyHtml);
  };

  const handlePrintThermal = () => {
    const items = record.items || [];
    const itemsHtml = items
      .map(
        (it) =>
          `<tr>
            <td>${escapeHtml(it.product_title)} (${escapeHtml(it.item_condition || 'GOOD')})</td>
            <td align="right">${Number(it.quantity || 0)}</td>
            <td align="right">${escapeHtml(currencySymbol)}${Number(it.refund_amount || 0).toLocaleString()}</td>
          </tr>`,
      )
      .join('');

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
        ${record.branch_name ? `<div style="font-size: 11px;">Branch: ${escapeHtml(record.branch_name)}</div>` : ''}
        ${companyPhone ? `<div style="font-size: 10px;">${escapeHtml(companyPhone)}</div>` : ''}
        <div style="font-size: 12px; font-weight: bold; margin-top: 4px;">RETURN CREDIT SLIP</div>
      </div>
      <hr />
      <div class="row"><span>Return #:</span><strong>${escapeHtml(record.return_number)}</strong></div>
      <div class="row"><span>Invoice #:</span><strong>${escapeHtml(record.invoice_number || '—')}</strong></div>
      <div class="row"><span>Date:</span><span>${escapeHtml(dateAndTimeFormat(record.return_date || record.created_at, 'DD MMM YYYY'))}</span></div>
      <div class="row"><span>Status:</span><strong>${escapeHtml(record.status)}</strong></div>
      <div class="row"><span>Customer:</span><span>${escapeHtml(record.customer_name || 'Guest')}</span></div>
      <hr />
      <table>
        <thead><tr><th align="left">Item</th><th align="right">Qty</th><th align="right">Amt</th></tr></thead>
        <tbody>${itemsHtml}</tbody>
      </table>
      <hr />
      <div class="row" style="font-size: 13px;"><strong>Total Credit:</strong><strong>${escapeHtml(currencySymbol)}${Number(record.refund_amount || 0).toLocaleString()}</strong></div>
      <hr />
      <div class="center" style="font-size: 10px;">${escapeHtml(footerText)}</div>
    `;

    openPrintWindow(`Return ${record.return_number}`, styles, bodyHtml);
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

export default PrintReturnCreditNote;
