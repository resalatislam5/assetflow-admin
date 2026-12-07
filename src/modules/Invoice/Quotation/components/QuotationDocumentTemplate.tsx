import { forwardRef } from 'react';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import type { IQuotation } from '../types/quotationTypes';

type Props = {
  quotation: IQuotation;
};

const QuotationDocumentTemplate = forwardRef<HTMLDivElement, Props>(
  ({ quotation }, ref) => {
    const { data: appConfigRes } = useGetAppConfigListQuery();
    const appConfig = appConfigRes?.data;
    const companyName = appConfig?.company_name || 'AssetFlow Ltd.';
    const companyPhone = appConfig?.phone || '';
    const companyEmail = appConfig?.email || '';
    const companyAddress = appConfig?.address || '';
    const currencySymbol = appConfig?.currency_symbol || '৳';
    const footerText =
      appConfig?.invoice_footer_text ||
      'Thank you for your business. This quotation is valid until the date specified above.';

    const items = quotation.items || [];

    return (
      <div
        ref={ref}
        style={{
          width: '794px',
          padding: '32px 36px',
          backgroundColor: '#ffffff',
          color: '#111827',
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontSize: '12px',
          lineHeight: 1.5,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            borderBottom: '2px solid #1e293b',
            paddingBottom: '14px',
            marginBottom: '18px',
          }}
        >
          <div>
            <h1 style={{ margin: '0 0 4px', fontSize: '22px', color: '#0f172a' }}>
              {companyName}
            </h1>
            {companyAddress && (
              <div style={{ color: '#475569', fontSize: '11px' }}>{companyAddress}</div>
            )}
            <div style={{ color: '#475569', fontSize: '11px' }}>
              {[companyPhone ? `Phone: ${companyPhone}` : '', companyEmail ? `Email: ${companyEmail}` : '']
                .filter(Boolean)
                .join(' | ')}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                fontSize: '20px',
                fontWeight: 700,
                letterSpacing: '1px',
                color: '#1e3a8a',
              }}
            >
              QUOTATION
            </div>
            <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '2px' }}>
              {quotation.quotation_number}
            </div>
            <div
              style={{
                display: 'inline-block',
                marginTop: '6px',
                padding: '2px 8px',
                border: '1px solid #334155',
                borderRadius: '4px',
                fontSize: '10px',
                fontWeight: 700,
              }}
            >
              {quotation.status}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '16px',
            marginBottom: '18px',
          }}
        >
          <div
            style={{
              flex: 1,
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              padding: '10px 12px',
              backgroundColor: '#f8fafc',
            }}
          >
            <div
              style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                color: '#64748b',
                marginBottom: '4px',
              }}
            >
              Quotation For
            </div>
            <div style={{ fontWeight: 700, fontSize: '13px', color: '#0f172a' }}>
              {quotation.customer_name || 'Customer'}
            </div>
            {quotation.customer_phone && (
              <div style={{ color: '#334155' }}>Phone: {quotation.customer_phone}</div>
            )}
            {quotation.customer_email && (
              <div style={{ color: '#334155' }}>Email: {quotation.customer_email}</div>
            )}
            {quotation.customer_address && (
              <div style={{ color: '#475569' }}>{quotation.customer_address}</div>
            )}
          </div>

          <div
            style={{
              width: '270px',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              padding: '10px 12px',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '2px 0', color: '#64748b' }}>Quotation Date:</td>
                  <td style={{ padding: '2px 0', textAlign: 'right', fontWeight: 600 }}>
                    {dateAndTimeFormat(quotation.quotation_date, 'DD MMM YYYY')}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '2px 0', color: '#64748b' }}>Valid Until:</td>
                  <td style={{ padding: '2px 0', textAlign: 'right', fontWeight: 600 }}>
                    {dateAndTimeFormat(quotation.valid_until, 'DD MMM YYYY')}
                  </td>
                </tr>
                {quotation.branch_name && (
                  <tr>
                    <td style={{ padding: '2px 0', color: '#64748b' }}>Branch:</td>
                    <td style={{ padding: '2px 0', textAlign: 'right', fontWeight: 600 }}>
                      {quotation.branch_name}
                    </td>
                  </tr>
                )}
                <tr>
                  <td style={{ padding: '2px 0', color: '#64748b' }}>Order Type:</td>
                  <td style={{ padding: '2px 0', textAlign: 'right', fontWeight: 600 }}>
                    {quotation.invoice_type}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginBottom: '16px',
            fontSize: '11px',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#1e293b', color: '#ffffff' }}>
              <th style={{ padding: '8px', textAlign: 'center', width: '36px' }}>#</th>
              <th style={{ padding: '8px', textAlign: 'left' }}>Item & SKU</th>
              <th style={{ padding: '8px', textAlign: 'center', width: '70px' }}>Unit</th>
              <th style={{ padding: '8px', textAlign: 'right', width: '70px' }}>Qty</th>
              <th style={{ padding: '8px', textAlign: 'right', width: '90px' }}>Unit Price</th>
              <th style={{ padding: '8px', textAlign: 'right', width: '75px' }}>Discount</th>
              <th style={{ padding: '8px', textAlign: 'right', width: '70px' }}>Tax</th>
              <th style={{ padding: '8px', textAlign: 'right', width: '100px' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={item.id || idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '7px 8px', textAlign: 'center' }}>{idx + 1}</td>
                <td style={{ padding: '7px 8px' }}>
                  <div style={{ fontWeight: 600, color: '#0f172a' }}>{item.product_title}</div>
                  <div style={{ fontSize: '10px', color: '#64748b' }}>
                    SKU: {item.sku}
                    {item.variant_name ? ` | ${item.variant_name}` : ''}
                  </div>
                </td>
                <td style={{ padding: '7px 8px', textAlign: 'center' }}>
                  {item.unit_name || 'PCS'}
                </td>
                <td style={{ padding: '7px 8px', textAlign: 'right' }}>
                  {Number(item.quantity)}
                </td>
                <td style={{ padding: '7px 8px', textAlign: 'right' }}>
                  {currencySymbol}
                  {Number(item.unit_price).toLocaleString()}
                </td>
                <td style={{ padding: '7px 8px', textAlign: 'right' }}>
                  {currencySymbol}
                  {Number(item.discount_amount || 0).toLocaleString()}
                </td>
                <td style={{ padding: '7px 8px', textAlign: 'right' }}>
                  {currencySymbol}
                  {Number(item.tax_amount || 0).toLocaleString()}
                </td>
                <td style={{ padding: '7px 8px', textAlign: 'right', fontWeight: 600 }}>
                  {currencySymbol}
                  {Number(item.total_amount).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
          <div style={{ flex: 1 }}>
            {quotation.terms_and_conditions && (
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontWeight: 700, fontSize: '11px', marginBottom: '2px' }}>
                  Terms & Conditions
                </div>
                <div style={{ color: '#475569', whiteSpace: 'pre-line', fontSize: '11px' }}>
                  {quotation.terms_and_conditions}
                </div>
              </div>
            )}
            {quotation.notes && (
              <div>
                <div style={{ fontWeight: 700, fontSize: '11px', marginBottom: '2px' }}>
                  Notes
                </div>
                <div style={{ color: '#475569', whiteSpace: 'pre-line', fontSize: '11px' }}>
                  {quotation.notes}
                </div>
              </div>
            )}
          </div>

          <div style={{ width: '260px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '4px 0', color: '#475569' }}>Subtotal:</td>
                  <td style={{ padding: '4px 0', textAlign: 'right' }}>
                    {currencySymbol}
                    {Number(quotation.subtotal_amount).toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 0', color: '#475569' }}>Discount:</td>
                  <td style={{ padding: '4px 0', textAlign: 'right' }}>
                    -{currencySymbol}
                    {Number(quotation.discount_amount || 0).toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '4px 0', color: '#475569' }}>Tax:</td>
                  <td style={{ padding: '4px 0', textAlign: 'right' }}>
                    {currencySymbol}
                    {Number(quotation.tax_amount || 0).toLocaleString()}
                  </td>
                </tr>
                <tr style={{ borderTop: '2px solid #1e293b' }}>
                  <td style={{ padding: '8px 0 4px', fontWeight: 700, fontSize: '14px' }}>
                    Grand Total:
                  </td>
                  <td
                    style={{
                      padding: '8px 0 4px',
                      textAlign: 'right',
                      fontWeight: 700,
                      fontSize: '14px',
                      color: '#1e3a8a',
                    }}
                  >
                    {currencySymbol}
                    {Number(quotation.grand_total_amount).toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div
          style={{
            marginTop: '36px',
            paddingTop: '12px',
            borderTop: '1px solid #cbd5e1',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            fontSize: '10px',
            color: '#64748b',
          }}
        >
          <div>{footerText}</div>
          <div style={{ textAlign: 'center', minWidth: '160px' }}>
            <div style={{ borderTop: '1px solid #334155', paddingTop: '4px', color: '#334155' }}>
              Authorized Signature
            </div>
          </div>
        </div>
      </div>
    );
  },
);

QuotationDocumentTemplate.displayName = 'QuotationDocumentTemplate';

export default QuotationDocumentTemplate;
