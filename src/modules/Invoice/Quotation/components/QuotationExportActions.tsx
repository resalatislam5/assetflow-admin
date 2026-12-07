import {
  FilePdfOutlined,
  MailOutlined,
  PrinterOutlined,
  WhatsAppOutlined,
} from '@ant-design/icons';
import { Button, Space, Tooltip } from 'antd';
import { useRef, useState } from 'react';
import generatePDF, { Margin, Resolution } from 'react-to-pdf';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import { useLazyGetSingleQuotationQuery } from '../api/quotationEndpoints';
import type { IQuotation } from '../types/quotationTypes';
import QuotationDocumentTemplate from './QuotationDocumentTemplate';

type Props = {
  quotation?: IQuotation;
  quotationId?: number | string;
  compact?: boolean;
  onAfterShare?: () => void;
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const QuotationExportActions = ({
  quotation,
  quotationId,
  compact = false,
  onAfterShare,
}: Props) => {
  const templateRef = useRef<HTMLDivElement>(null);
  const [loadedQuotation, setLoadedQuotation] = useState<IQuotation | undefined>(
    quotation,
  );
  const [downloading, setDownloading] = useState(false);
  const [fetchSingle] = useLazyGetSingleQuotationQuery();
  const { data: appConfigRes } = useGetAppConfigListQuery();
  const currencySymbol = appConfigRes?.data?.currency_symbol || '৳';
  const companyName = appConfigRes?.data?.company_name || 'AssetFlow';

  const activeQuotation = quotation || loadedQuotation;

  const ensureQuotationLoaded = async (): Promise<IQuotation | undefined> => {
    if (quotation) return quotation;
    if (!quotationId) return undefined;
    const res = await fetchSingle(quotationId).unwrap();
    if (res?.data) {
      setLoadedQuotation(res.data);
      return res.data;
    }
    return undefined;
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const target = await ensureQuotationLoaded();
      if (!target) return;
      await new Promise((resolve) => setTimeout(resolve, 80));
      if (!templateRef.current) return;
      await generatePDF(() => templateRef.current, {
        filename: `${target.quotation_number}.pdf`,
        method: 'save',
        resolution: Resolution.MEDIUM,
        page: {
          margin: Margin.SMALL,
          format: 'A4',
          orientation: 'portrait',
        },
        canvas: {
          mimeType: 'image/png',
          qualityRatio: 1,
          useCORS: true,
        },
      });
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = async () => {
    const target = await ensureQuotationLoaded();
    if (!target) return;
    await new Promise((resolve) => setTimeout(resolve, 80));
    if (!templateRef.current) return;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!DOCTYPE html><html><head><title>${escapeHtml(target.quotation_number)}</title><style>@page{size:A4;margin:10mm;}body{margin:0;}</style></head><body>${templateRef.current.outerHTML}</body></html>`,
    );
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const buildShareText = (target: IQuotation): string => {
    const validStr = dateAndTimeFormat(target.valid_until, 'DD MMM YYYY');
    const totalStr = `${currencySymbol}${Number(target.grand_total_amount || 0).toLocaleString()}`;
    return `Hello ${target.customer_name || 'Customer'},\n\nPlease find your quotation ${target.quotation_number} from ${companyName}.\nTotal Amount: ${totalStr}\nValid Until: ${validStr}\n\nThank you for your business.`;
  };

  const handleShareWhatsApp = async () => {
    const target = await ensureQuotationLoaded();
    if (!target) return;
    const rawPhone = (target.customer_phone || '').replace(/[^\d]/g, '');
    const text = encodeURIComponent(buildShareText(target));
    const url = rawPhone
      ? `https://wa.me/${rawPhone}?text=${text}`
      : `https://wa.me/?text=${text}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    onAfterShare?.();
  };

  const handleShareEmail = async () => {
    const target = await ensureQuotationLoaded();
    if (!target) return;
    const subject = encodeURIComponent(
      `Quotation ${target.quotation_number} from ${companyName}`,
    );
    const body = encodeURIComponent(buildShareText(target));
    const recipient = target.customer_email || '';
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
    onAfterShare?.();
  };

  return (
    <>
      <Space size='small'>
        <Tooltip title='Download Quotation PDF'>
          <Button
            size={compact ? 'small' : 'middle'}
            icon={<FilePdfOutlined />}
            loading={downloading}
            onClick={() => void handleDownloadPdf()}
          >
            {!compact && 'Download PDF'}
          </Button>
        </Tooltip>
        {!compact && (
          <>
            <Button
              icon={<PrinterOutlined />}
              onClick={() => void handlePrint()}
            >
              Print
            </Button>
            <Tooltip title='Share via WhatsApp'>
              <Button
                icon={<WhatsAppOutlined />}
                onClick={() => void handleShareWhatsApp()}
              >
                WhatsApp
              </Button>
            </Tooltip>
            <Tooltip title='Share via Email'>
              <Button
                icon={<MailOutlined />}
                onClick={() => void handleShareEmail()}
              >
                Email
              </Button>
            </Tooltip>
          </>
        )}
      </Space>

      {activeQuotation && (
        <div
          style={{
            position: 'fixed',
            left: '-10000px',
            top: 0,
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          <QuotationDocumentTemplate
            ref={templateRef}
            quotation={activeQuotation}
          />
        </div>
      )}
    </>
  );
};

export default QuotationExportActions;
