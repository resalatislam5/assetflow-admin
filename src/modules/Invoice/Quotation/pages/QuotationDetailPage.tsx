import {
  ArrowLeftOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  CopyOutlined,
  EditOutlined,
  RollbackOutlined,
  SendOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Row,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import {
  useDuplicateQuotationMutation,
  useGetSingleQuotationQuery,
  useUpdateQuotationStatusMutation,
} from '../api/quotationEndpoints';
import ConvertQuotationModal from '../components/ConvertQuotationModal';
import QuotationExportActions from '../components/QuotationExportActions';
import type { IQuotationItem, QuotationStatus } from '../types/quotationTypes';

const QuotationDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { can_create, can_update } = useCheckPermission('QUOTATION');
  const { can_create: canCreateInvoice } = useCheckPermission('INVOICE');
  const [convertOpen, setConvertOpen] = useState(false);

  const { data: appConfigRes } = useGetAppConfigListQuery();
  const currencySymbol = appConfigRes?.data?.currency_symbol || '৳';

  const { data, isLoading } = useGetSingleQuotationQuery(id || '', { skip: !id });
  const [updateStatus, { isLoading: isUpdatingStatus }] =
    useUpdateQuotationStatusMutation();
  const [duplicateQuotation, { isLoading: isDuplicating }] =
    useDuplicateQuotationMutation();

  const quotation = data?.data;

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!quotation) {
    return (
      <Card style={{ textAlign: 'center', padding: '40px 0' }}>
        <h3>Quotation not found</h3>
        <Button onClick={() => navigate('/invoices/quotations')}>
          Back to Quotations
        </Button>
      </Card>
    );
  }

  const getStatusTag = (status: QuotationStatus) => {
    switch (status) {
      case 'DRAFT':
        return <Tag color='default'>DRAFT</Tag>;
      case 'SENT':
        return <Tag color='blue'>SENT</Tag>;
      case 'ACCEPTED':
        return <Tag color='cyan'>ACCEPTED</Tag>;
      case 'CONVERTED':
        return <Tag color='green'>CONVERTED</Tag>;
      case 'REJECTED':
        return <Tag color='red'>REJECTED</Tag>;
      case 'EXPIRED':
        return <Tag color='orange'>EXPIRED</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const today = dayjs().format('YYYY-MM-DD');
  const isExpiredByDate =
    String(quotation.valid_until).slice(0, 10) < today &&
    quotation.status !== 'CONVERTED';
  const canConvert =
    canCreateInvoice &&
    (quotation.status === 'DRAFT' ||
      quotation.status === 'SENT' ||
      quotation.status === 'ACCEPTED') &&
    !isExpiredByDate;

  const handleStatusChange = async (
    nextStatus: Exclude<QuotationStatus, 'CONVERTED'>,
  ) => {
    try {
      await updateStatus({ id: quotation.id, status: nextStatus }).unwrap();
    } catch {
      return;
    }
  };

  const handleDuplicate = async () => {
    try {
      const res = await duplicateQuotation(quotation.id).unwrap();
      if (res?.data?.id) {
        navigate(`/invoices/quotations/${res.data.id}/edit`);
      }
    } catch {
      return;
    }
  };

  return (
    <ContainerLayout
      title={`Quotation: ${quotation.quotation_number}`}
      options={{ showButton: false, showSearch: false }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/invoices/quotations')}
        >
          Back to Quotations
        </Button>

        <Space wrap>
          <QuotationExportActions
            quotation={quotation}
            onAfterShare={() => {
              if (can_update && quotation.status === 'DRAFT') {
                void handleStatusChange('SENT');
              }
            }}
          />

          {can_create && (
            <Button
              icon={<CopyOutlined />}
              loading={isDuplicating}
              onClick={() => void handleDuplicate()}
            >
              Duplicate
            </Button>
          )}

          {can_update && quotation.status !== 'CONVERTED' && (
            <Button
              icon={<EditOutlined />}
              onClick={() =>
                navigate(`/invoices/quotations/${quotation.id}/edit`)
              }
            >
              Edit
            </Button>
          )}

          {can_update && quotation.status === 'DRAFT' && (
            <Button
              icon={<SendOutlined />}
              loading={isUpdatingStatus}
              onClick={() => void handleStatusChange('SENT')}
            >
              Mark as Sent
            </Button>
          )}

          {can_update &&
            (quotation.status === 'DRAFT' || quotation.status === 'SENT') && (
              <Button
                icon={<CheckOutlined />}
                loading={isUpdatingStatus}
                onClick={() => void handleStatusChange('ACCEPTED')}
              >
                Mark Accepted
              </Button>
            )}

          {can_update &&
            (quotation.status === 'DRAFT' ||
              quotation.status === 'SENT' ||
              quotation.status === 'ACCEPTED') && (
              <>
                <Button
                  danger
                  icon={<CloseOutlined />}
                  loading={isUpdatingStatus}
                  onClick={() => void handleStatusChange('REJECTED')}
                >
                  Mark Rejected
                </Button>
                <Button
                  icon={<ClockCircleOutlined />}
                  loading={isUpdatingStatus}
                  onClick={() => void handleStatusChange('EXPIRED')}
                >
                  Mark Expired
                </Button>
              </>
            )}

          {can_update &&
            (quotation.status === 'REJECTED' ||
              quotation.status === 'EXPIRED') && (
              <Button
                icon={<RollbackOutlined />}
                loading={isUpdatingStatus}
                onClick={() => void handleStatusChange('DRAFT')}
              >
                Reopen as Draft
              </Button>
            )}

          {canConvert && (
            <Button
              type='primary'
              icon={<SwapOutlined />}
              onClick={() => setConvertOpen(true)}
            >
              Convert to Invoice
            </Button>
          )}
        </Space>
      </div>

      {quotation.status === 'CONVERTED' && quotation.converted_invoice_id && (
        <Alert
          type='success'
          showIcon
          style={{ marginBottom: 16 }}
          message={`Converted to Invoice ${quotation.converted_invoice_number || ''}`}
          description='This quotation has been converted to an Invoice. You can open the invoice to collect payment via Money Receipt or Update Payment.'
          action={
            <Button
              type='primary'
              size='small'
              onClick={() =>
                navigate(`/invoices/${quotation.converted_invoice_id}`)
              }
            >
              Open Invoice {quotation.converted_invoice_number}
            </Button>
          }
        />
      )}

      {isExpiredByDate && (
        <Alert
          type='warning'
          showIcon
          style={{ marginBottom: 16 }}
          message='Quotation Validity Expired'
          description='The Valid Until date has passed. Update the Valid Until date to convert this quotation into an invoice.'
        />
      )}

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={12}>
          <Card title='Customer Information' size='small' style={{ height: '100%' }}>
            <Descriptions column={1} size='small'>
              <Descriptions.Item label='Customer'>
                <strong>{quotation.customer_name}</strong>
              </Descriptions.Item>
              <Descriptions.Item label='Phone'>
                {quotation.customer_phone || 'N/A'}
              </Descriptions.Item>
              <Descriptions.Item label='Email'>
                {quotation.customer_email || 'N/A'}
              </Descriptions.Item>
              <Descriptions.Item label='Address'>
                {quotation.customer_address || 'N/A'}
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>

        <Col xs={24} md={12}>
          <Card title='Quotation Metadata' size='small' style={{ height: '100%' }}>
            <Descriptions column={2} size='small'>
              <Descriptions.Item label='Quotation #'>
                <strong>{quotation.quotation_number}</strong>
              </Descriptions.Item>
              <Descriptions.Item label='Status'>
                {getStatusTag(quotation.status)}
              </Descriptions.Item>
              <Descriptions.Item label='Quotation Date'>
                {dateAndTimeFormat(quotation.quotation_date, 'DD MMM YYYY')}
              </Descriptions.Item>
              <Descriptions.Item label='Valid Until'>
                {dateAndTimeFormat(quotation.valid_until, 'DD MMM YYYY')}
              </Descriptions.Item>
              <Descriptions.Item label='Branch'>
                {quotation.branch_name || 'Default'}
              </Descriptions.Item>
              <Descriptions.Item label='Warehouse'>
                {quotation.warehouse_name || 'Auto-assign'}
              </Descriptions.Item>
              <Descriptions.Item label='Invoice Type'>
                <Tag>{quotation.invoice_type}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label='Created By'>
                {quotation.created_by_name || 'System'}
              </Descriptions.Item>
              {quotation.status === 'CONVERTED' && quotation.converted_at && (
                <>
                  <Descriptions.Item label='Converted At'>
                    {dateAndTimeFormat(
                      quotation.converted_at,
                      'DD MMM YYYY hh:mm A',
                    )}
                  </Descriptions.Item>
                  <Descriptions.Item label='Converted By'>
                    {quotation.converted_by_name || 'System'}
                  </Descriptions.Item>
                </>
              )}
            </Descriptions>
          </Card>
        </Col>
      </Row>

      <Card title='Quoted Items' size='small' style={{ marginBottom: 16 }}>
        <Table<IQuotationItem>
          dataSource={quotation.items || []}
          rowKey='id'
          pagination={false}
          scroll={{ x: true }}
          columns={[
            {
              title: '#',
              width: 50,
              render: (_, __, idx) => idx + 1,
            },
            {
              title: 'Product',
              render: (_, item) => (
                <div>
                  <div style={{ fontWeight: 500 }}>{item.product_title}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    SKU: {item.sku}
                    {item.variant_name ? ` | ${item.variant_name}` : ''}
                  </div>
                </div>
              ),
            },
            {
              title: 'Warehouse',
              dataIndex: 'warehouse_name',
              render: (val) => val || 'Auto',
            },
            {
              title: 'Unit',
              dataIndex: 'unit_name',
              render: (val) => val || 'PCS',
            },
            {
              title: 'Qty',
              dataIndex: 'quantity',
              align: 'right',
              render: (val) => Number(val),
            },
            {
              title: 'Unit Price',
              dataIndex: 'unit_price',
              align: 'right',
              render: (val) => `${currencySymbol}${Number(val).toLocaleString()}`,
            },
            {
              title: 'Discount',
              dataIndex: 'discount_amount',
              align: 'right',
              render: (val) =>
                `${currencySymbol}${Number(val || 0).toLocaleString()}`,
            },
            {
              title: 'Tax',
              dataIndex: 'tax_amount',
              align: 'right',
              render: (val) =>
                `${currencySymbol}${Number(val || 0).toLocaleString()}`,
            },
            {
              title: 'Total',
              dataIndex: 'total_amount',
              align: 'right',
              render: (val) => (
                <strong>
                  {currencySymbol}
                  {Number(val).toLocaleString()}
                </strong>
              ),
            },
          ]}
        />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={14}>
          <Card title='Terms & Notes' size='small' style={{ height: '100%' }}>
            <div style={{ marginBottom: 12 }}>
              <Typography.Text strong>Terms & Conditions</Typography.Text>
              <div style={{ color: '#475569', whiteSpace: 'pre-line', marginTop: 4 }}>
                {quotation.terms_and_conditions || 'No terms specified.'}
              </div>
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <div>
              <Typography.Text strong>Notes</Typography.Text>
              <div style={{ color: '#475569', whiteSpace: 'pre-line', marginTop: 4 }}>
                {quotation.notes || 'No notes specified.'}
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} md={10}>
          <Card title='Financial Summary' size='small' style={{ height: '100%' }}>
            <Descriptions column={1} size='small'>
              <Descriptions.Item label='Subtotal'>
                {currencySymbol}
                {Number(quotation.subtotal_amount).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label='Discount'>
                -{currencySymbol}
                {Number(quotation.discount_amount || 0).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label='Tax'>
                {currencySymbol}
                {Number(quotation.tax_amount || 0).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label='Grand Total'>
                <Typography.Title
                  level={4}
                  style={{ margin: 0, color: '#1d4ed8' }}
                >
                  {currencySymbol}
                  {Number(quotation.grand_total_amount).toLocaleString()}
                </Typography.Title>
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>
      </Row>

      <ConvertQuotationModal
        open={convertOpen}
        quotation={{
          id: quotation.id,
          quotation_number: quotation.quotation_number,
          branch_id: quotation.branch_id,
          warehouse_id: quotation.warehouse_id,
          invoice_type: quotation.invoice_type,
          notes: quotation.notes,
        }}
        onClose={() => setConvertOpen(false)}
      />
    </ContainerLayout>
  );
};

export default QuotationDetailPage;
