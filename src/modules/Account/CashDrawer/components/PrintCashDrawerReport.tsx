import { PrinterOutlined } from '@ant-design/icons';
import { Button, Col, Divider, Flex, Modal, Row, Segmented, Space, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import type { TReceiptPaperSize } from '../../../AppConfig/types/appConfigTypes';
import type { ICashDrawerSingle } from '../types/cashDrawerTypes';

const { Text, Title } = Typography;

interface PrintCashDrawerReportProps {
  open: boolean;
  session: ICashDrawerSingle | null;
  onClose: () => void;
}

const formatCurrency = (val: number | null | undefined) =>
  `৳${Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const PrintCashDrawerReport = ({ open, session, onClose }: PrintCashDrawerReportProps) => {
  const printRef = useRef<HTMLDivElement>(null);
  const { data: appConfigRes } = useGetAppConfigListQuery(undefined, { skip: !open });
  const defaultSize: TReceiptPaperSize = appConfigRes?.data?.receipt_paper_size || '80MM';
  const [paperSize, setPaperSize] = useState<TReceiptPaperSize>(defaultSize);

  useEffect(() => {
    if (appConfigRes?.data?.receipt_paper_size) {
      setPaperSize(appConfigRes.data.receipt_paper_size);
    }
  }, [appConfigRes?.data?.receipt_paper_size]);

  const handlePrint = () => {
    const contentEl = printRef.current;
    if (!contentEl) return;

    const printWindow = window.open('', '_blank', 'width=820,height=920');
    if (!printWindow) {
      window.print();
      return;
    }

    const pageWidth =
      paperSize === '58MM' ? '58mm' : paperSize === '80MM' ? '80mm' : '210mm';

    printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>${session?.session_number || 'Shift Report'}</title>
  <style>
    @page { size: ${paperSize === 'A4' ? 'A4' : `${pageWidth} auto`}; margin: ${paperSize === 'A4' ? '14mm' : '3mm'}; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111827; margin: 0 auto; max-width: ${pageWidth}; font-size: ${paperSize === '58MM' ? '11px' : '12px'}; }
    .box { border: 1px solid #d1d5db; border-radius: 6px; padding: 8px; margin-bottom: 10px; }
    .row { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
    .divider { border-top: 1px dashed #9ca3af; margin: 6px 0; }
    .center { text-align: center; }
    .bold { font-weight: 700; }
  </style>
</head>
<body>
  ${contentEl.innerHTML}
</body>
</html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 200);
  };

  if (!session) return null;

  const isOpen = session.status === 'OPEN';
  const isThermal = paperSize === '58MM' || paperSize === '80MM';
  const previewWidth = paperSize === '58MM' ? 280 : paperSize === '80MM' ? 360 : '100%';

  const mobileNet =
    Number(session.total_mobile_banking_in || 0) -
    Number(session.total_mobile_banking_out || 0);
  const bankNet =
    Number(session.total_bank_in || 0) - Number(session.total_bank_out || 0);
  const cashNet =
    Number(session.total_cash_sales || 0) +
    Number(session.total_cash_receipts || 0) -
    Number(session.total_cash_refunds || 0);
  const grandCollection = cashNet + mobileNet + bankNet;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={
        <Flex align='center' justify='space-between' style={{ paddingRight: 28 }}>
          <span>
            {isOpen
              ? `Shift X-Report (Mid-Shift) — ${session.session_number}`
              : `Shift Z-Report (End-of-Shift) — ${session.session_number}`}
          </span>
          <Segmented
            size='small'
            value={paperSize}
            onChange={(val) => setPaperSize(val as TReceiptPaperSize)}
            options={[
              { label: '58mm', value: '58MM' },
              { label: '80mm', value: '80MM' },
              { label: 'A4', value: 'A4' },
            ]}
          />
        </Flex>
      }
      width={720}
      footer={[
        <Button key='close' onClick={onClose}>
          Close
        </Button>,
        <Button key='print' type='primary' icon={<PrinterOutlined />} onClick={handlePrint}>
          {isOpen ? `Print X-Report (${paperSize})` : `Print Z-Report (${paperSize})`}
        </Button>,
      ]}
    >
      <div
        ref={printRef}
        style={{
          padding: 8,
          maxWidth: previewWidth,
          margin: isThermal ? '0 auto' : undefined,
        }}
      >
        <Space direction='vertical' size={14} style={{ width: '100%' }}>
          <div
            className='center'
            style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 10, textAlign: 'center' }}
          >
            <Title level={isThermal ? 5 : 4} style={{ margin: 0 }}>
              {isOpen
                ? 'POS Shift X-Report (Mid-Shift Reading)'
                : 'POS Shift Z-Report (End-of-Shift Final)'}
            </Title>
            <Space size={8} style={{ marginTop: 4 }}>
              <Text type='secondary' style={{ fontSize: 12 }}>
                Session: {session.session_number}
              </Text>
              <Tag color={isOpen ? 'green' : 'default'}>{session.status}</Tag>
            </Space>
          </div>

          <Row gutter={[12, 6]} style={{ fontSize: 12 }}>
            <Col span={isThermal ? 24 : 12}>
              <Text type='secondary'>Account: </Text>
              <Text strong>{session.account_name}</Text>
            </Col>
            <Col span={isThermal ? 24 : 12}>
              <Text type='secondary'>Branch: </Text>
              <Text strong>{session.branch_name || 'Global'}</Text>
            </Col>
            <Col span={isThermal ? 24 : 12}>
              <Text type='secondary'>Opened By: </Text>
              <Text strong>{session.opened_by_name || '-'}</Text>
            </Col>
            <Col span={isThermal ? 24 : 12}>
              <Text type='secondary'>Opened At: </Text>
              <Text strong>{dayjs(session.opened_at).format('YYYY-MM-DD hh:mm A')}</Text>
            </Col>
            {isOpen ? (
              <Col span={24}>
                <Text type='secondary'>Generated At: </Text>
                <Text strong>{dayjs().format('YYYY-MM-DD hh:mm A')} (Active Shift)</Text>
              </Col>
            ) : (
              <>
                <Col span={isThermal ? 24 : 12}>
                  <Text type='secondary'>Closed By: </Text>
                  <Text strong>{session.closed_by_name || '-'}</Text>
                </Col>
                <Col span={isThermal ? 24 : 12}>
                  <Text type='secondary'>Closed At: </Text>
                  <Text strong>
                    {session.closed_at
                      ? dayjs(session.closed_at).format('YYYY-MM-DD hh:mm A')
                      : '-'}
                  </Text>
                </Col>
              </>
            )}
          </Row>

          <div
            className='box'
            style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}
          >
            <Text strong className='bold' style={{ display: 'block', marginBottom: 8 }}>
              Cash Drawer Reconciliation
            </Text>
            <Space direction='vertical' size={6} style={{ width: '100%', fontSize: 12 }}>
              <Flex justify='space-between' className='row'>
                <span>Opening Cash</span>
                <span>{formatCurrency(session.opening_cash)}</span>
              </Flex>
              <Flex justify='space-between' className='row'>
                <span>Cash Sales (+)</span>
                <span>{formatCurrency(session.total_cash_sales)}</span>
              </Flex>
              <Flex justify='space-between' className='row'>
                <span>Cash Receipts (+)</span>
                <span>{formatCurrency(session.total_cash_receipts)}</span>
              </Flex>
              <Flex justify='space-between' className='row'>
                <span>Cash In (+)</span>
                <span>{formatCurrency(session.total_cash_in)}</span>
              </Flex>
              <Flex justify='space-between' className='row'>
                <span>Cash Refunds (-)</span>
                <span>{formatCurrency(session.total_cash_refunds)}</span>
              </Flex>
              <Flex justify='space-between' className='row'>
                <span>Cash Expenses / Purchases (-)</span>
                <span>{formatCurrency(session.total_cash_expenses)}</span>
              </Flex>
              <Flex justify='space-between' className='row'>
                <span>Cash Out (-)</span>
                <span>{formatCurrency(session.total_cash_out)}</span>
              </Flex>
              <Divider className='divider' style={{ margin: '6px 0' }} />
              <Flex justify='space-between' className='row bold'>
                <Text strong>Expected Cash</Text>
                <Text strong>{formatCurrency(session.expected_cash)}</Text>
              </Flex>
              {!isOpen && (
                <>
                  <Flex justify='space-between' className='row bold'>
                    <Text strong>Counted Closing Cash</Text>
                    <Text strong>
                      {session.closing_cash !== null
                        ? formatCurrency(session.closing_cash)
                        : '-'}
                    </Text>
                  </Flex>
                  <Flex justify='space-between' className='row bold'>
                    <Text strong>Variance</Text>
                    <Text strong>{formatCurrency(session.variance_amount)}</Text>
                  </Flex>
                  <Flex justify='space-between' className='row'>
                    <Text type='secondary'>Variance Posted to Ledger</Text>
                    <Text>{session.variance_posted_to_ledger ? 'YES' : 'NO'}</Text>
                  </Flex>
                </>
              )}
            </Space>
          </div>

          {((session.opening_denominations && session.opening_denominations.length > 0) ||
            (session.closing_denominations && session.closing_denominations.length > 0)) && (
            <div
              className='box'
              style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}
            >
              <Text strong className='bold' style={{ display: 'block', marginBottom: 8 }}>
                Denomination Breakdown
              </Text>
              <Space direction='vertical' size={6} style={{ width: '100%', fontSize: 12 }}>
                {session.opening_denominations && session.opening_denominations.length > 0 && (
                  <div>
                    <Text type='secondary'>Opening: </Text>
                    <span>
                      {session.opening_denominations
                        .map((d) => `৳${d.denomination}×${d.count}`)
                        .join(', ')}
                    </span>
                  </div>
                )}
                {session.closing_denominations && session.closing_denominations.length > 0 && (
                  <div>
                    <Text type='secondary'>Closing: </Text>
                    <span>
                      {session.closing_denominations
                        .map((d) => `৳${d.denomination}×${d.count}`)
                        .join(', ')}
                    </span>
                  </div>
                )}
              </Space>
            </div>
          )}

          {session.movements && session.movements.length > 0 && (
            <div
              className='box'
              style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}
            >
              <Text strong className='bold' style={{ display: 'block', marginBottom: 8 }}>
                Mid-Shift Cash Movements ({session.movements.length})
              </Text>
              <Space direction='vertical' size={4} style={{ width: '100%', fontSize: 12 }}>
                {session.movements.map((mv) => (
                  <Flex key={mv.id} justify='space-between' className='row'>
                    <span>
                      [{mv.type}] {mv.reason} ({mv.movement_number})
                    </span>
                    <Text strong>
                      {mv.type === 'CASH_IN' ? '+' : '-'}
                      {formatCurrency(mv.amount)}
                    </Text>
                  </Flex>
                ))}
              </Space>
            </div>
          )}

          <div
            className='box'
            style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 12 }}
          >
            <Text strong className='bold' style={{ display: 'block', marginBottom: 8 }}>
              Digital & Bank Collections (Shift Total)
            </Text>
            <Space direction='vertical' size={6} style={{ width: '100%', fontSize: 12 }}>
              <Flex justify='space-between' className='row'>
                <span>Mobile Banking Net</span>
                <span>{formatCurrency(mobileNet)}</span>
              </Flex>
              <Flex justify='space-between' className='row'>
                <span>Bank / Card Net</span>
                <span>{formatCurrency(bankNet)}</span>
              </Flex>
              <Divider className='divider' style={{ margin: '6px 0' }} />
              <Flex justify='space-between' className='row bold'>
                <Text strong>Grand Total Net Collection</Text>
                <Text strong>{formatCurrency(grandCollection)}</Text>
              </Flex>
            </Space>
          </div>
        </Space>
      </div>
    </Modal>
  );
};

export default PrintCashDrawerReport;
