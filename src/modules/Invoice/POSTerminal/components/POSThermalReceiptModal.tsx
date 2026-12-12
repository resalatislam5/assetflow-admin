import { PrinterOutlined } from '@ant-design/icons';
import { Button, Divider, Modal, Typography } from 'antd';
import { useCallback, useEffect, useRef } from 'react';
import { imageUrl } from '../../../../common/utils/quarry';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import type { IPOSCompletedOrder } from '../types/posTerminalTypes';

interface Props {
  open: boolean;
  onClose: () => void;
  order: IPOSCompletedOrder | null;
}

const POSThermalReceiptModal = ({ open, onClose, order }: Props) => {
  const { data: appConfigRes } = useGetAppConfigListQuery();
  const appConfig = appConfigRes?.data;
  const autoPrintedOrderIdRef = useRef<number | null>(null);

  const companyName = appConfig?.company_name || 'AssetFlow Ltd.';
  const currencySymbol = appConfig?.currency_symbol || '৳';
  const paperSize = appConfig?.receipt_paper_size || '80MM';
  const showLogo = appConfig?.show_logo_on_receipt !== false && Boolean(appConfig?.logo);
  const footerText = appConfig?.invoice_footer_text || 'Thank you for shopping with us!';

  const pageSizeCss =
    paperSize === '58MM' ? '58mm auto' : paperSize === 'A4' ? 'A4' : '80mm auto';
  const bodyWidthCss =
    paperSize === '58MM' ? '50mm' : paperSize === 'A4' ? '190mm' : '72mm';

  const handlePrint = useCallback(() => {
    if (!order) return;
    const receiptEl = document.getElementById('thermal-receipt');
    if (!receiptEl) {
      window.print();
      return;
    }

    const existingIframe = document.getElementById('pos-thermal-print-iframe');
    if (existingIframe) {
      existingIframe.remove();
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'pos-thermal-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument;
    const iframeWindow = iframe.contentWindow;
    if (!doc || !iframeWindow) {
      iframe.remove();
      window.print();
      return;
    }

    let printed = false;
    const triggerPrint = () => {
      if (printed) return;
      printed = true;
      iframeWindow.onafterprint = () => {
        iframe.remove();
      };
      iframeWindow.focus();
      iframeWindow.print();
    };

    iframe.onload = triggerPrint;

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt ${order.invoice_number || order.order_number || ''}</title>
          <style>
            @page { size: ${pageSizeCss}; margin: 4mm; }
            body {
              font-family: monospace;
              font-size: 12px;
              color: #000;
              margin: 0;
              padding: 4px;
              width: ${bodyWidthCss};
            }
            table { width: 100%; border-collapse: collapse; font-size: 11px; }
            th, td { padding: 3px 0; }
            hr { border: none; border-top: 1px dashed #999; margin: 6px 0; }
          </style>
        </head>
        <body>${receiptEl.innerHTML}</body>
      </html>
    `);
    doc.close();

    setTimeout(triggerPrint, 250);
  }, [bodyWidthCss, order, pageSizeCss]);

  useEffect(() => {
    if (
      open &&
      order &&
      appConfig?.auto_print_receipt &&
      autoPrintedOrderIdRef.current !== order.id
    ) {
      autoPrintedOrderIdRef.current = order.id;
      const timer = setTimeout(() => {
        handlePrint();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [appConfig?.auto_print_receipt, handlePrint, open, order]);

  if (!order) return null;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={[
        <Button key='close' onClick={onClose}>
          Close
        </Button>,
        <Button
          key='print'
          type='primary'
          icon={<PrinterOutlined />}
          onClick={handlePrint}
        >
          Print Receipt
        </Button>,
      ]}
      width={400}
      centered
      title='Sales Receipt'
    >
      <div
        id='thermal-receipt'
        style={{
          fontFamily: 'monospace',
          fontSize: 12,
          color: '#000',
          padding: '8px 4px',
          lineHeight: 1.4,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          {showLogo && appConfig?.logo && (
            <img
              src={`${imageUrl}${appConfig.logo}`}
              alt={companyName}
              style={{ maxHeight: 42, maxWidth: 160, objectFit: 'contain', marginBottom: 4 }}
            />
          )}
          <Typography.Title level={4} style={{ margin: 0 }}>
            {companyName}
          </Typography.Title>
          {appConfig?.address && (
            <div style={{ fontSize: 10, color: '#555' }}>{appConfig.address}</div>
          )}
          {appConfig?.phone && (
            <div style={{ fontSize: 10, color: '#555' }}>Tel: {appConfig.phone}</div>
          )}
          {appConfig?.tax_registration_no && (
            <div style={{ fontSize: 10, color: '#555' }}>
              Tax ID: {appConfig.tax_registration_no}
            </div>
          )}
          {order.branch_name && (
            <div style={{ fontSize: 11, fontWeight: 'bold' }}>
              Branch: {order.branch_name}
            </div>
          )}
          <div style={{ fontSize: 10, color: '#666' }}>
            {new Date(order.created_at || order.invoice_date).toLocaleString()}
          </div>
        </div>

        <Divider style={{ margin: '6px 0', borderColor: '#bbb' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
          <span>Invoice #:</span>
          <strong>{order.invoice_number || order.order_number}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
          <span>Customer:</span>
          <span>{order.customer_name || 'Walk-in Customer'}</span>
        </div>
        {order.customer_phone && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
            <span>Phone:</span>
            <span>{order.customer_phone}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
          <span>Payment:</span>
          <span>{order.payment_method}</span>
        </div>

        <Divider style={{ margin: '6px 0', borderColor: '#bbb' }} />

        <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px dashed #999', textAlign: 'left' }}>
              <th style={{ paddingBottom: 4 }}>Item</th>
              <th style={{ textAlign: 'center', paddingBottom: 4 }}>Qty</th>
              <th style={{ textAlign: 'right', paddingBottom: 4 }}>Price</th>
              <th style={{ textAlign: 'right', paddingBottom: 4 }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {(order.items || []).map((item, idx) => {
              const itemSubtotal = Number(
                item.subtotal_amount ??
                  Number(item.unit_price) * Number(item.quantity),
              );
              const isFree =
                itemSubtotal > 0 &&
                Number(item.discount_amount || 0) >= itemSubtotal &&
                Number(item.total_amount) === 0;
              return (
                <tr key={idx} style={{ borderBottom: '1px dotted #e0e0e0' }}>
                  <td style={{ paddingTop: 4, paddingBottom: 4 }}>
                    <div>{item.product_title}</div>
                    {item.variant_name && (
                      <span style={{ fontSize: 10, color: '#666' }}>
                        ({item.variant_name})
                      </span>
                    )}
                    {isFree && (
                      <div style={{ fontSize: 10, fontWeight: 'bold' }}>
                        FREE
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: 'center', paddingTop: 4, paddingBottom: 4 }}>
                    {Number(item.quantity)} {item.unit_name || ''}
                  </td>
                  <td style={{ textAlign: 'right', paddingTop: 4, paddingBottom: 4 }}>
                    {currencySymbol}{Number(item.unit_price).toFixed(2)}
                  </td>
                  <td style={{ textAlign: 'right', paddingTop: 4, paddingBottom: 4, fontWeight: 'bold' }}>
                    {currencySymbol}{Number(item.total_amount).toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <Divider style={{ margin: '6px 0', borderColor: '#bbb' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
          <span>Subtotal:</span>
          <span>{currencySymbol}{Number(order.subtotal_amount || 0).toFixed(2)}</span>
        </div>
        {Number(order.campaign_discount_amount || 0) > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#cf1322' }}>
            <span>
              Campaign Discount{order.promotion_name ? ` (${order.promotion_name})` : ''}:
            </span>
            <span>-{currencySymbol}{Number(order.campaign_discount_amount).toFixed(2)}</span>
          </div>
        )}
        {Number(order.coupon_discount_amount || 0) > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#cf1322' }}>
            <span>Coupon Discount{order.coupon_code ? ` (${order.coupon_code})` : ''}:</span>
            <span>-{currencySymbol}{Number(order.coupon_discount_amount).toFixed(2)}</span>
          </div>
        )}
        {Number(order.discount_amount || 0) >
          Number(order.campaign_discount_amount || 0) +
            Number(order.coupon_discount_amount || 0) && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#cf1322' }}>
            <span>Other Discount:</span>
            <span>
              -{currencySymbol}
              {(
                Number(order.discount_amount || 0) -
                Number(order.campaign_discount_amount || 0) -
                Number(order.coupon_discount_amount || 0)
              ).toFixed(2)}
            </span>
          </div>
        )}
        {Number(order.tax_amount || 0) > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
            <span>VAT / Tax:</span>
            <span>+{currencySymbol}{Number(order.tax_amount).toFixed(2)}</span>
          </div>
        )}

        <Divider style={{ margin: '6px 0', borderColor: '#000' }} />

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 'bold' }}>
          <span>Grand Total:</span>
          <span>{currencySymbol}{Number(order.grand_total_amount || 0).toFixed(2)}</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginTop: 4 }}>
          <span>Tendered:</span>
          <span>{currencySymbol}{Number(order.tendered_amount || order.paid_amount || 0).toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
          <span>Paid:</span>
          <span>{currencySymbol}{Number(order.paid_amount || 0).toFixed(2)}</span>
        </div>
        {order.payments && order.payments.length > 0 && (
          <div style={{ marginTop: 4, paddingLeft: 6, borderLeft: '2px solid #ccc' }}>
            {order.payments.map((payment, idx) => (
              <div
                key={`${payment.receipt_number}-${idx}`}
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#333' }}
              >
                <span>
                  {payment.payment_type.replace(/_/g, ' ')}
                  {payment.reference ? ` (Ref: ${payment.reference})` : ''}:
                </span>
                <span>{currencySymbol}{Number(payment.applied_amount || 0).toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
        {Number(order.due_amount || 0) > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 'bold', color: '#cf1322' }}>
            <span>Due:</span>
            <span>{currencySymbol}{Number(order.due_amount).toFixed(2)}</span>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 'bold', color: '#389e0d' }}>
          <span>Change Returned:</span>
          <span>{currencySymbol}{Number(order.change_amount || 0).toFixed(2)}</span>
        </div>

        <Divider style={{ margin: '8px 0', borderColor: '#bbb' }} />

        <div style={{ textAlign: 'center', fontSize: 10, color: '#666', marginTop: 8 }}>
          {footerText}
          <div>Please keep this receipt for warranty and returns.</div>
        </div>
      </div>
    </Modal>
  );
};

export default POSThermalReceiptModal;
