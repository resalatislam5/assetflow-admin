import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CloseCircleOutlined,
  DownloadOutlined,
  EyeOutlined,
  FileDoneOutlined,
  PlusOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import { Button, Card, Col, DatePicker, Row, Select, Statistic, Tag } from 'antd';
import dayjs from 'dayjs';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import useActiveLocation from '../../../../common/hooks/useActiveLocation';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import AntTable from '../../../../common/Table/AntTable';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { ImagePreview } from '../../../../common/components/Image';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import {
  SelectBranch,
  SelectProduct,
  SelectWarehouse,
} from '../../../../common/SelectWithApi';
import { useGetStockAdjustmentsQuery } from '../api/stockAdjustEndpoints';
import CreateStockAdjustModal from '../components/CreateStockAdjustModal';
import ViewStockAdjustModal from '../components/ViewStockAdjustModal';
import type {
  IStockAdjustment,
  IStockAdjustmentQuery,
  TransactionType,
} from '../types/stockAdjustTypes';

const StockAdjustList = () => {
  const { can_create } = useCheckPermission('STOCK_ADJUSTMENT');
  const { isBranch, isWarehouse } = useActiveLocation();
  const dispatch = useAppDispatch();
  const { query, setQuery } = useQueryParams<IStockAdjustmentQuery>();

  const { data, isLoading, isFetching } = useGetStockAdjustmentsQuery(query);

  const adjustments = data?.data || [];
  const totalAdjustments = data?.total || adjustments.length;
  const totalPositive = Number(data?.summary?.total_added || 0);
  const totalNegative = Number(data?.summary?.total_deducted || 0);
  const netVariance = Number(data?.summary?.net_variance || 0);

  const handleBranchFilter = (value?: string | number) => {
    setQuery({ branch_id: value || undefined, page: 1 });
  };

  const handleWarehouseFilter = (value?: string | number) => {
    setQuery({ warehouse_id: value || undefined, page: 1 });
  };

  const handleProductFilter = (value?: string | number) => {
    setQuery({ product_id: value || undefined, page: 1 });
  };

  const handleTypeFilter = (value?: string) => {
    setQuery({ transaction_type: value || undefined, page: 1 });
  };

  const handleDateRangeChange = (
    dates: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null,
  ) => {
    if (dates && dates[0] && dates[1]) {
      setQuery({
        start_date: dates[0].format('YYYY-MM-DD'),
        end_date: dates[1].format('YYYY-MM-DD'),
        page: 1,
      });
    } else {
      setQuery({
        start_date: undefined,
        end_date: undefined,
        page: 1,
      });
    }
  };

  const handleExportCsv = () => {
    if (!adjustments.length) return;
    const headers = [
      'ID',
      'Date',
      'Product',
      'SKU',
      'Variant',
      'Batch',
      'Branch',
      'Warehouse',
      'Type',
      'Quantity Change',
      'Before Qty',
      'After Qty',
      'Notes',
      'Recorded By',
    ];
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows = adjustments.map((row) =>
      [
        row.id,
        dateAndTimeFormat(row.created_at),
        row.product_title,
        row.product_sku,
        row.variant_name || '',
        row.batch_number || '',
        row.branch_name || 'Central',
        row.warehouse_name || '',
        row.transaction_type,
        row.quantity_change,
        row.previous_quantity,
        row.new_quantity,
        row.notes || '',
        row.created_by_name || 'System',
      ]
        .map(escapeCell)
        .join(','),
    );
    const csvContent = [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `stock-adjustments-${dayjs().format('YYYY-MM-DD')}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getTransactionTag = (type: TransactionType) => {
    switch (type) {
      case 'DAMAGED':
        return (
          <Tag color='error' icon={<CloseCircleOutlined />}>
            DAMAGED
          </Tag>
        );
      case 'EXPIRED':
        return (
          <Tag color='magenta' icon={<CloseCircleOutlined />}>
            EXPIRED
          </Tag>
        );
      case 'MANUAL_ADJUSTMENT':
        return (
          <Tag color='blue' icon={<SwapOutlined />}>
            MANUAL ADJUSTMENT
          </Tag>
        );
      case 'PURCHASE_RECEIVED':
        return (
          <Tag color='success' icon={<ArrowUpOutlined />}>
            PURCHASE RECEIVED
          </Tag>
        );
      case 'TRANSFER_IN':
        return (
          <Tag color='geekblue' icon={<SwapOutlined />}>
            TRANSFER IN
          </Tag>
        );
      case 'TRANSFER_OUT':
        return (
          <Tag color='orange' icon={<SwapOutlined />}>
            TRANSFER OUT
          </Tag>
        );
      case 'OPENING_STOCK':
        return (
          <Tag color='purple' icon={<ArrowUpOutlined />}>
            OPENING STOCK
          </Tag>
        );
      default:
        return <Tag color='default'>{type}</Tag>;
    }
  };

  return (
    <ContainerLayout
      title='Stock Adjustments'
      options={{
        showButton: can_create,
        showSearch: true,
      }}
      buttonText='New Adjustment'
      onClick={() =>
        dispatch(
          openModal({
            title: 'Record Stock Adjustment',
            content: <CreateStockAdjustModal />,
            open: true,
            width: 700,
          }),
        )
      }
      additionalFilter={
        <>
          {!isBranch && (
            <Col xs={24} sm={12} lg={4}>
              <SelectBranch
                standalone
                placeholder='Filter by Branch'
                value={query.branch_id ? Number(query.branch_id) : undefined}
                onChange={handleBranchFilter}
              />
            </Col>
          )}
          {!isWarehouse && (
            <Col xs={24} sm={12} lg={4}>
              <SelectWarehouse
                standalone
                placeholder='Filter by Warehouse'
                value={
                  query.warehouse_id ? Number(query.warehouse_id) : undefined
                }
                onChange={handleWarehouseFilter}
              />
            </Col>
          )}
          <Col xs={24} sm={12} lg={4}>
            <SelectProduct
              standalone
              placeholder='Filter by Product'
              value={query.product_id ? Number(query.product_id) : undefined}
              onChange={handleProductFilter}
            />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <Select
              style={{ width: '100%' }}
              placeholder='Filter by Type'
              allowClear
              value={query.transaction_type}
              onChange={handleTypeFilter}
              options={[
                { label: 'All Adjustments', value: 'ALL' },
                { label: 'Manual Adjustment', value: 'MANUAL_ADJUSTMENT' },
                { label: 'Damaged / Write-Off', value: 'DAMAGED' },
                { label: 'Expired', value: 'EXPIRED' },
                { label: 'Opening Stock', value: 'OPENING_STOCK' },
              ]}
            />
          </Col>
          <Col xs={24} sm={12} lg={5}>
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              value={
                query.start_date && query.end_date
                  ? [dayjs(query.start_date), dayjs(query.end_date)]
                  : null
              }
              onChange={handleDateRangeChange}
            />
          </Col>
          <Col xs={24} sm={12} lg={3}>
            <Button
              icon={<DownloadOutlined />}
              onClick={handleExportCsv}
              disabled={!adjustments.length}
              style={{ width: '100%' }}
            >
              Export CSV
            </Button>
          </Col>
        </>
      }
    >
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={6}>
          <Card
            size='small'
            bordered={false}
            style={{ background: '#f6ffed', border: '1px solid #b7eb8f' }}
          >
            <Statistic
              title='Total Adjustments'
              value={totalAdjustments}
              prefix={<FileDoneOutlined style={{ color: '#52c41a' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card
            size='small'
            bordered={false}
            style={{ background: '#e6f4ff', border: '1px solid #91caff' }}
          >
            <Statistic
              title='Stock Added (+)'
              value={totalPositive}
              prefix={<PlusOutlined style={{ color: '#1677ff' }} />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card
            size='small'
            bordered={false}
            style={{ background: '#fff1f0', border: '1px solid #ffa39e' }}
          >
            <Statistic
              title='Stock Deducted (-)'
              value={totalNegative}
              prefix={<ArrowDownOutlined style={{ color: '#cf1322' }} />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card
            size='small'
            bordered={false}
            style={{ background: '#fffbe6', border: '1px solid #ffe58f' }}
          >
            <Statistic
              title='Net Qty Variance'
              value={netVariance}
              valueStyle={{
                color: netVariance >= 0 ? '#389e0d' : '#cf1322',
              }}
            />
          </Card>
        </Col>
      </Row>

      <AntTable<IStockAdjustment>
        dataSource={adjustments}
        rowKey='id'
        loading={isLoading || isFetching}
        total={totalAdjustments}
        columns={[
          {
            title: 'Date',
            dataIndex: 'created_at',
            key: 'created_at',
            width: 170,
            render: (date: string) => dateAndTimeFormat(date),
          },
          {
            title: 'Product Image',
            dataIndex: 'product_image',
            key: 'product_image',
            width: 80,
            align: 'center',
            render: (src?: string) => (
              <ImagePreview src={src || ''} width={40} height={40} />
            ),
          },
          {
            title: 'Product Details',
            dataIndex: 'product_title',
            key: 'product_title',
            render: (title: string, record) => (
              <div>
                <strong>{title}</strong>
                {record.variant_name && (
                  <div style={{ fontSize: '12px', color: '#595959' }}>
                    Variant: {record.variant_name}
                  </div>
                )}
                <div style={{ fontSize: '11px', color: '#999' }}>
                  SKU: {record.product_sku}
                  {record.batch_number ? ` | Batch: ${record.batch_number}` : ''}
                </div>
              </div>
            ),
          },
          {
            title: 'Branch',
            dataIndex: 'branch_name',
            key: 'branch_name',
            width: 140,
            render: (branch: string) =>
              branch || <span style={{ color: '#999' }}>Central</span>,
          },
          {
            title: 'Warehouse',
            dataIndex: 'warehouse_name',
            key: 'warehouse_name',
            width: 150,
          },
          {
            title: 'Adjustment Type',
            dataIndex: 'transaction_type',
            key: 'transaction_type',
            width: 160,
            render: (type: TransactionType) => getTransactionTag(type),
          },
          {
            title: 'Quantity Change',
            dataIndex: 'quantity_change',
            key: 'quantity_change',
            width: 130,
            align: 'center',
            render: (val: number) => {
              const num = Number(val);
              const color =
                num > 0 ? '#52c41a' : num < 0 ? '#cf1322' : '#595959';
              return (
                <span style={{ fontWeight: 700, color, fontSize: '14px' }}>
                  {num > 0 ? `+${num}` : num}
                </span>
              );
            },
          },
          {
            title: 'Before Qty',
            dataIndex: 'previous_quantity',
            key: 'previous_quantity',
            width: 100,
            align: 'center',
          },
          {
            title: 'After Qty',
            dataIndex: 'new_quantity',
            key: 'new_quantity',
            width: 100,
            align: 'center',
            render: (val: number) => <strong>{val}</strong>,
          },
          {
            title: 'Notes / Reason',
            dataIndex: 'notes',
            key: 'notes',
            render: (notes: string) =>
              notes || <span style={{ color: '#999' }}>-</span>,
          },
          {
            title: 'Recorded By',
            dataIndex: 'created_by_name',
            key: 'created_by_name',
            width: 130,
            render: (name: string) =>
              name || <span style={{ color: '#999' }}>System</span>,
          },
          {
            title: 'Action',
            key: 'action',
            width: 80,
            align: 'center',
            render: (_, record) => (
              <Button
                size='small'
                icon={<EyeOutlined />}
                onClick={() =>
                  dispatch(
                    openModal({
                      title: 'Stock Adjustment Details',
                      content: <ViewStockAdjustModal id={record.id} />,
                      open: true,
                      width: 680,
                    }),
                  )
                }
              />
            ),
          },
        ]}
      />
    </ContainerLayout>
  );
};

export default StockAdjustList;
