import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CopyOutlined,
  EyeOutlined,
  FileDoneOutlined,
  FileTextOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
  Tooltip,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import DeleteButton from '../../../../common/Button/DeleteButton';
import EditButton from '../../../../common/Button/EditButton';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import { SelectCustomer } from '../../../../common/SelectWithApi';
import AntTable from '../../../../common/Table/AntTable';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import {
  useDeleteQuotationMutation,
  useDuplicateQuotationMutation,
  useGetQuotationListQuery,
  useGetQuotationSummaryQuery,
} from '../api/quotationEndpoints';
import ConvertQuotationModal, {
  type IConvertQuotationTarget,
} from '../components/ConvertQuotationModal';
import QuotationExportActions from '../components/QuotationExportActions';
import type {
  IQuotationListItem,
  IQuotationQuery,
  QuotationStatus,
} from '../types/quotationTypes';

const QuotationList = () => {
  const { can_create, can_update, can_delete } = useCheckPermission('QUOTATION');
  const { can_create: canCreateInvoice } = useCheckPermission('INVOICE');
  const navigate = useNavigate();
  const { query, setQuery } = useQueryParams<IQuotationQuery>();
  const [convertTarget, setConvertTarget] =
    useState<IConvertQuotationTarget | null>(null);

  const { data: appConfigRes } = useGetAppConfigListQuery();
  const currencySymbol = appConfigRes?.data?.currency_symbol || '৳';

  const { data, isLoading, isFetching } = useGetQuotationListQuery(query);
  const { data: summaryData, isLoading: isSummaryLoading } =
    useGetQuotationSummaryQuery();
  const [duplicateQuotation, { isLoading: isDuplicating }] =
    useDuplicateQuotationMutation();
  const [deleteQuotation] = useDeleteQuotationMutation();

  const summary = summaryData?.data;

  const handleDuplicate = async (id: number) => {
    try {
      const res = await duplicateQuotation(id).unwrap();
      if (res?.data?.id) {
        navigate(`/invoices/quotations/${res.data.id}/edit`);
      }
    } catch {
      return;
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteQuotation(id).unwrap();
    } catch {
      return;
    }
  };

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

  return (
    <ContainerLayout
      title='Quotations & Estimates'
      buttonText='Create Quotation'
      options={{ showButton: can_create, showSearch: true }}
      onClick={() => navigate('/invoices/quotations/create')}
      additionalFilter={
        <Space wrap>
          <Select
            allowClear
            placeholder='Filter by Status'
            style={{ width: 170 }}
            value={query.status}
            onChange={(val) =>
              setQuery({ status: val as QuotationStatus | undefined, page: 1 })
            }
            options={[
              { label: 'Draft', value: 'DRAFT' },
              { label: 'Sent', value: 'SENT' },
              { label: 'Accepted', value: 'ACCEPTED' },
              { label: 'Converted', value: 'CONVERTED' },
              { label: 'Rejected', value: 'REJECTED' },
              { label: 'Expired', value: 'EXPIRED' },
            ]}
          />
          <div style={{ width: 220 }}>
            <SelectCustomer
              name='customer_filter'
              placeholder='Filter by Customer'
              allowClear
              noStyle
              value={query.customer_id ? Number(query.customer_id) : undefined}
              onChange={(val) =>
                setQuery({
                  customer_id: val ? Number(val) : undefined,
                  page: 1,
                })
              }
            />
          </div>
          <DatePicker.RangePicker
            format='YYYY-MM-DD'
            value={
              query.from_date && query.to_date
                ? [dayjs(query.from_date), dayjs(query.to_date)]
                : null
            }
            onChange={(dates) => {
              setQuery({
                from_date: dates?.[0]
                  ? dates[0].format('YYYY-MM-DD')
                  : undefined,
                to_date: dates?.[1]
                  ? dates[1].format('YYYY-MM-DD')
                  : undefined,
                page: 1,
              });
            }}
          />
        </Space>
      }
    >
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} md={6}>
          <Card size='small' loading={isSummaryLoading}>
            <Statistic
              title='Total Quotations'
              value={summary?.total_quotations || 0}
              prefix={<FileTextOutlined style={{ color: '#2563eb' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size='small' loading={isSummaryLoading}>
            <Statistic
              title='Open (Draft / Sent)'
              value={(summary?.draft_count || 0) + (summary?.sent_count || 0)}
              prefix={<ClockCircleOutlined style={{ color: '#d97706' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size='small' loading={isSummaryLoading}>
            <Statistic
              title='Converted to Invoice'
              value={summary?.converted_count || 0}
              prefix={<CheckCircleOutlined style={{ color: '#16a34a' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size='small' loading={isSummaryLoading}>
            <Statistic
              title='Converted Value'
              value={Number(summary?.converted_amount || 0)}
              prefix={<FileDoneOutlined style={{ color: '#0f766e' }} />}
              formatter={(val) =>
                `${currencySymbol}${Number(val).toLocaleString()}`
              }
            />
          </Card>
        </Col>
      </Row>

      <AntTable<IQuotationListItem>
        dataSource={data?.data || []}
        total={data?.total || 0}
        loading={isLoading || isFetching}
        rowKey='id'
        columns={[
          {
            title: 'Quotation #',
            dataIndex: 'quotation_number',
            render: (val, record) => (
              <Button
                type='link'
                style={{ padding: 0, fontWeight: 600 }}
                onClick={() => navigate(`/invoices/quotations/${record.id}`)}
              >
                {val}
              </Button>
            ),
          },
          {
            title: 'Customer',
            key: 'customer',
            render: (_, record) => (
              <div>
                <div style={{ fontWeight: 500 }}>{record.customer_name}</div>
                {record.customer_phone && (
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {record.customer_phone}
                  </div>
                )}
              </div>
            ),
          },
          {
            title: 'Date',
            dataIndex: 'quotation_date',
            render: (val) => dateAndTimeFormat(val, 'DD MMM YYYY'),
          },
          {
            title: 'Valid Until',
            dataIndex: 'valid_until',
            render: (val, record) => {
              const isPast =
                String(val).slice(0, 10) < today &&
                record.status !== 'CONVERTED';
              return (
                <span style={{ color: isPast ? '#dc2626' : undefined }}>
                  {dateAndTimeFormat(val, 'DD MMM YYYY')}
                </span>
              );
            },
          },
          {
            title: 'Branch',
            dataIndex: 'branch_name',
            render: (val) => val || <Tag>Default</Tag>,
          },
          {
            title: 'Grand Total',
            dataIndex: 'grand_total_amount',
            align: 'right',
            render: (val) => (
              <strong>
                {currencySymbol}
                {Number(val || 0).toLocaleString()}
              </strong>
            ),
          },
          {
            title: 'Status',
            dataIndex: 'status',
            render: (val: QuotationStatus, record) => (
              <Space direction='vertical' size={2}>
                {getStatusTag(val)}
                {record.converted_invoice_id && record.converted_invoice_number && (
                  <Button
                    type='link'
                    size='small'
                    style={{ padding: 0, height: 'auto', fontSize: 11 }}
                    onClick={() =>
                      navigate(`/invoices/${record.converted_invoice_id}`)
                    }
                  >
                    {record.converted_invoice_number}
                  </Button>
                )}
              </Space>
            ),
          },
          {
            title: 'Action',
            key: 'action',
            width: 210,
            render: (_, record) => {
              const isConvertible =
                canCreateInvoice &&
                (record.status === 'DRAFT' ||
                  record.status === 'SENT' ||
                  record.status === 'ACCEPTED') &&
                String(record.valid_until).slice(0, 10) >= today;

              return (
                <Space size='small'>
                  <Tooltip title='View Details'>
                    <Button
                      size='small'
                      icon={<EyeOutlined />}
                      onClick={() =>
                        navigate(`/invoices/quotations/${record.id}`)
                      }
                    />
                  </Tooltip>

                  {record.status !== 'CONVERTED' && (
                    <EditButton
                      can_update={can_update}
                      onClick={() =>
                        navigate(`/invoices/quotations/${record.id}/edit`)
                      }
                    />
                  )}

                  {can_create && (
                    <Tooltip title='Duplicate Quotation'>
                      <Button
                        size='small'
                        icon={<CopyOutlined />}
                        loading={isDuplicating}
                        onClick={() => void handleDuplicate(record.id)}
                      />
                    </Tooltip>
                  )}

                  {isConvertible && (
                    <Tooltip title='Convert to Invoice'>
                      <Button
                        size='small'
                        type='primary'
                        icon={<SwapOutlined />}
                        onClick={() =>
                          setConvertTarget({
                            id: record.id,
                            quotation_number: record.quotation_number,
                            branch_id: record.branch_id,
                            warehouse_id: record.warehouse_id,
                          })
                        }
                      />
                    </Tooltip>
                  )}

                  <QuotationExportActions quotationId={record.id} compact />

                  {record.status !== 'CONVERTED' && (
                    <DeleteButton
                      can_delete={can_delete}
                      onClick={() => void handleDelete(record.id)}
                    />
                  )}
                </Space>
              );
            },
          },
        ]}
      />

      <ConvertQuotationModal
        open={Boolean(convertTarget)}
        quotation={convertTarget}
        onClose={() => setConvertTarget(null)}
      />
    </ContainerLayout>
  );
};

export default QuotationList;
